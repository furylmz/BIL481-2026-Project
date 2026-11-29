package com.unihelp.auth;

import com.unihelp.auth.dto.AccountDto;
import com.unihelp.auth.dto.LoginRequest;
import com.unihelp.auth.dto.MessageResponse;
import com.unihelp.auth.dto.RegisterRequest;
import com.unihelp.auth.security.AuthenticatedUser;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * UC1 business logic (T3.1), following Design Document §2.2.1 steps 1–5.
 * Plain passwords and raw verification tokens are never stored or logged (NFR-02).
 */
@Service
public class AuthServiceImpl implements AuthService {

    /** Shown for users whose account no longer exists (e.g. anonymized, FR-08). */
    static final String UNKNOWN_ALIAS = "Former member";

    private final UserRepository userRepository;
    private final AllowedDomainRepository allowedDomainRepository;
    private final VerificationTokenRepository tokenRepository;
    private final AliasGenerator aliasGenerator;
    private final PasswordEncoder passwordEncoder;
    private final SessionRevoker sessionRevoker;
    private final ApplicationEventPublisher events;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();
    /** Compared against when the e-mail is unknown, so the response time does not reveal it. */
    private final String dummyHash;

    @Autowired
    public AuthServiceImpl(UserRepository userRepository,
                           AllowedDomainRepository allowedDomainRepository,
                           VerificationTokenRepository tokenRepository,
                           AliasGenerator aliasGenerator,
                           PasswordEncoder passwordEncoder,
                           SessionRevoker sessionRevoker,
                           ApplicationEventPublisher events) {
        this(userRepository, allowedDomainRepository, tokenRepository, aliasGenerator, passwordEncoder,
                sessionRevoker, events, Clock.systemUTC());
    }

    /** Clock is injectable so that the 24-hour and 15-minute rules can be unit tested. */
    AuthServiceImpl(UserRepository userRepository,
                    AllowedDomainRepository allowedDomainRepository,
                    VerificationTokenRepository tokenRepository,
                    AliasGenerator aliasGenerator,
                    PasswordEncoder passwordEncoder,
                    SessionRevoker sessionRevoker,
                    ApplicationEventPublisher events,
                    Clock clock) {
        this.userRepository = userRepository;
        this.allowedDomainRepository = allowedDomainRepository;
        this.tokenRepository = tokenRepository;
        this.aliasGenerator = aliasGenerator;
        this.passwordEncoder = passwordEncoder;
        this.sessionRevoker = sessionRevoker;
        this.events = events;
        this.clock = clock;
        this.dummyHash = passwordEncoder.encode("UniHelp-dummy-password-1");
    }

    // ---------------------------------------------------------------- register (FR-01 – FR-04)

    @Override
    @Transactional
    public MessageResponse register(RegisterRequest request) {
        String email = normalizeEmail(request.email());
        // FR-01: exact domain match, checked before any write so no user record is created.
        if (!allowedDomainRepository.existsById(domainOf(email))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, DOMAIN_NOT_ALLOWED);
        }
        Instant now = clock.instant();
        Optional<User> existing = userRepository.findByEmail(email);
        if (existing.isPresent()) {
            User user = existing.get();
            // A PENDING account whose link expired is replaced, so the student is not blocked forever.
            boolean abandoned = user.getStatus() == AccountStatus.PENDING
                    && !tokenRepository.existsByUserIdAndUsedAtIsNullAndExpiresAtAfter(user.getId(), now);
            if (!abandoned) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, EMAIL_TAKEN);
            }
            tokenRepository.deleteByUserId(user.getId());
            userRepository.delete(user);
            userRepository.flush();
        }

        String alias = aliasGenerator.generate(userRepository::existsByDisplayAlias);
        User user = userRepository.save(new User(email, passwordEncoder.encode(request.password()), alias));

        String rawToken = newRawToken();
        tokenRepository.save(new VerificationToken(user.getId(), sha256(rawToken), now.plus(VERIFICATION_TOKEN_TTL)));
        events.publishEvent(new VerificationMailRequested(email, rawToken));
        return new MessageResponse(REGISTERED);
    }

    // ---------------------------------------------------------------- verify (FR-03)

    @Override
    @Transactional
    public MessageResponse verify(String token) {
        if (token == null || token.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, INVALID_TOKEN);
        }
        VerificationToken stored = tokenRepository.findByTokenHash(sha256(token.trim()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, INVALID_TOKEN));
        if (stored.isUsed()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, INVALID_TOKEN);
        }
        Instant now = clock.instant();
        if (stored.isExpiredAt(now)) {
            throw new ResponseStatusException(HttpStatus.GONE, EXPIRED_TOKEN);
        }
        User user = userRepository.findById(stored.getUserId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, INVALID_TOKEN));
        stored.markUsed(now);
        user.activate();
        return new MessageResponse(VERIFIED);
    }

    // ---------------------------------------------------------------- login (FR-05, FR-28)

    /**
     * The failure counter must survive the error response, so ResponseStatusException does not
     * roll the transaction back. The user row is locked for the whole check.
     */
    @Override
    @Transactional(noRollbackFor = ResponseStatusException.class)
    public LoginResult authenticate(LoginRequest request) {
        String email = normalizeEmail(request.email());
        Optional<User> found = userRepository.findByEmailForUpdate(email);
        if (found.isEmpty()) {
            passwordEncoder.matches(request.password(), dummyHash);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, INVALID_CREDENTIALS);
        }
        User user = found.get();
        Instant now = clock.instant();

        // A running lock is reported even for the correct password (FR-05).
        if (user.isLockedAt(now)) {
            passwordEncoder.matches(request.password(), dummyHash);
            throw new ResponseStatusException(HttpStatus.LOCKED, LOCKED);
        }
        user.releaseExpiredLock(now);

        boolean passwordMatches = passwordEncoder.matches(request.password(), user.getPasswordHash());
        // PENDING and SUSPENDED accounts are only revealed to someone who knows the password.
        if (user.getStatus() == AccountStatus.PENDING || user.getStatus() == AccountStatus.SUSPENDED) {
            if (!passwordMatches) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, INVALID_CREDENTIALS);
            }
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    user.getStatus() == AccountStatus.PENDING ? NOT_VERIFIED : SUSPENDED);
        }
        if (!passwordMatches) {
            boolean lockedNow = user.recordFailedLogin(now, MAX_FAILED_ATTEMPTS, LOCK_DURATION);
            throw lockedNow
                    ? new ResponseStatusException(HttpStatus.LOCKED, LOCKED)
                    : new ResponseStatusException(HttpStatus.UNAUTHORIZED, INVALID_CREDENTIALS);
        }
        user.recordSuccessfulLogin();
        return new LoginResult(new AuthenticatedUser(user.getId(), user.getRole()), toAccountDto(user));
    }

    // ---------------------------------------------------------------- profile

    @Override
    @Transactional(readOnly = true)
    public AccountDto getOwnAccount(Long currentUserId) {
        return toAccountDto(requireUser(currentUserId, HttpStatus.UNAUTHORIZED));
    }

    @Override
    @Transactional
    public AccountDto setNotificationsEnabled(Long currentUserId, boolean enabled) {
        User user = requireUser(currentUserId, HttpStatus.UNAUTHORIZED);
        user.setNotificationsEnabled(enabled);
        return toAccountDto(user);
    }

    // ---------------------------------------------------------------- suspension (FR-28)

    @Override
    @Transactional
    public AccountStatus setSuspended(Long userId, boolean suspended) {
        User user = userRepository.findByIdForUpdate(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        if (user.getRole() == Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Administrator accounts cannot be suspended");
        }
        if (user.getStatus() == AccountStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Unverified accounts cannot be suspended");
        }
        if (suspended && user.getStatus() != AccountStatus.SUSPENDED) {
            user.suspend();
            sessionRevoker.revokeAll(user.getId());
        } else if (!suspended) {
            user.unsuspend();
        }
        return user.getStatus();
    }

    // ---------------------------------------------------------------- UserQuery (FR-04, NFR-04)

    @Override
    @Transactional(readOnly = true)
    public String getDisplayAlias(Long userId) {
        return userRepository.findById(userId).map(User::getDisplayAlias).orElse(UNKNOWN_ALIAS);
    }

    // ---------------------------------------------------------------- helpers

    private User requireUser(Long userId, HttpStatus missingStatus) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(missingStatus, "Account not found"));
    }

    static AccountDto toAccountDto(User user) {
        return new AccountDto(user.getEmail(), user.getDisplayAlias(), user.getRole(), user.getStatus(),
                user.isNotificationsEnabled());
    }

    static String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    /** Part after the last "@"; compared for exact equality with allowed_domains (FR-01). */
    static String domainOf(String normalizedEmail) {
        int at = normalizedEmail.lastIndexOf('@');
        return at < 0 ? "" : normalizedEmail.substring(at + 1);
    }

    /** 32 random bytes, URL-safe Base64 without padding (Design Document §2.2.1 step 3). */
    private String newRawToken() {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    static String sha256(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }
}
