package com.unihelp.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.unihelp.auth.dto.LoginRequest;
import com.unihelp.auth.dto.RegisterRequest;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

/**
 * Unit tests of the UC1 rules (TC-01, TC-02 in the QA Plan): domain allow-list (FR-01),
 * 24-hour single-use link (FR-03), 5 failures → 15-minute lock (FR-05) and suspension (FR-28).
 */
class AuthServiceImplTest {

    private static final Instant NOW = Instant.parse("2026-11-29T10:00:00Z");
    private static final String PASSWORD = "Secret123";

    private final UserRepository users = mock(UserRepository.class);
    private final AllowedDomainRepository domains = mock(AllowedDomainRepository.class);
    private final VerificationTokenRepository tokens = mock(VerificationTokenRepository.class);
    private final SessionRevoker sessionRevoker = mock(SessionRevoker.class);
    private final ApplicationEventPublisher events = mock(ApplicationEventPublisher.class);
    private final PasswordEncoder encoder = new BCryptPasswordEncoder(4);
    private final MutableClock clock = new MutableClock(NOW);
    private AuthServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new AuthServiceImpl(users, domains, tokens, new AliasGenerator(), encoder, sessionRevoker,
                events, clock);
        when(domains.existsById("etu.edu.tr")).thenReturn(true);
    }

    // ------------------------------------------------------------------ FR-01, FR-02, FR-04

    @Test
    void registrationWithNonUniversityDomainIsRejectedWithoutWriting() {
        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> service.register(new RegisterRequest("ali@gmail.com", PASSWORD)));
        assertEquals(HttpStatus.BAD_REQUEST, error.getStatusCode());
        assertEquals(AuthService.DOMAIN_NOT_ALLOWED, error.getReason());
        verify(users, never()).save(any());
    }

    @Test
    void suffixOfAllowedDomainIsNotAccepted() {
        assertThrows(ResponseStatusException.class,
                () -> service.register(new RegisterRequest("a@etu.edu.tr.example.com", PASSWORD)));
        assertThrows(ResponseStatusException.class,
                () -> service.register(new RegisterRequest("a@mail.etu.edu.tr", PASSWORD)));
        verify(users, never()).save(any());
    }

    @Test
    void registrationStoresHashAliasAndPendingStatusAndSendsLink() {
        AtomicReference<User> saved = new AtomicReference<>();
        when(users.save(any(User.class))).thenAnswer(inv -> {
            User user = inv.getArgument(0);
            ReflectionTestUtils.setField(user, "id", 7L);
            saved.set(user);
            return user;
        });

        assertEquals(AuthService.REGISTERED,
                service.register(new RegisterRequest("  A.Student@ETU.edu.tr ", PASSWORD)).message());

        User user = saved.get();
        assertEquals("a.student@etu.edu.tr", user.getEmail());
        assertEquals(AccountStatus.PENDING, user.getStatus());
        assertNotEquals(PASSWORD, user.getPasswordHash());
        assertTrue(encoder.matches(PASSWORD, user.getPasswordHash()));
        assertTrue(user.getDisplayAlias().matches("[A-Z][a-z]+[A-Z][a-z]+\\d{3,4}"), user.getDisplayAlias());
        assertTrue(!user.getDisplayAlias().toLowerCase().contains("student"));
        verify(tokens).save(any(VerificationToken.class));
        verify(events).publishEvent(any(VerificationMailRequested.class));
    }

    @Test
    void duplicateEmailIsRejectedWith409() {
        User existing = activeUser();
        when(users.findByEmail("a.student@etu.edu.tr")).thenReturn(Optional.of(existing));
        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> service.register(new RegisterRequest("a.student@etu.edu.tr", PASSWORD)));
        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
        assertEquals(AuthService.EMAIL_TAKEN, error.getReason());
    }

    // ------------------------------------------------------------------ FR-03

    @Test
    void verificationLinkExpiresAfter24Hours() {
        VerificationToken token = new VerificationToken(7L, AuthServiceImpl.sha256("raw"),
                NOW.plus(AuthService.VERIFICATION_TOKEN_TTL));
        when(tokens.findByTokenHash(AuthServiceImpl.sha256("raw"))).thenReturn(Optional.of(token));
        clock.set(NOW.plus(Duration.ofHours(24)));

        ResponseStatusException error = assertThrows(ResponseStatusException.class, () -> service.verify("raw"));
        assertEquals(HttpStatus.GONE, error.getStatusCode());
    }

    @Test
    void verificationActivatesAccountOnceOnly() {
        User user = pendingUser();
        VerificationToken token = new VerificationToken(7L, AuthServiceImpl.sha256("raw"),
                NOW.plus(AuthService.VERIFICATION_TOKEN_TTL));
        when(tokens.findByTokenHash(AuthServiceImpl.sha256("raw"))).thenReturn(Optional.of(token));
        when(users.findById(7L)).thenReturn(Optional.of(user));

        assertEquals(AuthService.VERIFIED, service.verify("raw").message());
        assertEquals(AccountStatus.ACTIVE, user.getStatus());

        ResponseStatusException reuse = assertThrows(ResponseStatusException.class, () -> service.verify("raw"));
        assertEquals(HttpStatus.BAD_REQUEST, reuse.getStatusCode());
    }

    // ------------------------------------------------------------------ FR-05

    @Test
    void fifthConsecutiveFailureLocksAccountFor15Minutes() {
        User user = activeUser();
        when(users.findByEmailForUpdate("a.student@etu.edu.tr")).thenReturn(Optional.of(user));

        for (int i = 1; i <= 4; i++) {
            assertStatus(HttpStatus.UNAUTHORIZED, () -> service.authenticate(login("Wrong1234")));
        }
        assertStatus(HttpStatus.LOCKED, () -> service.authenticate(login("Wrong1234")));
        assertEquals(AccountStatus.LOCKED, user.getStatus());
        assertEquals(NOW.plus(AuthService.LOCK_DURATION), user.getLockedUntil());

        // Correct password during the lock is still refused.
        clock.set(NOW.plus(Duration.ofMinutes(14)));
        assertStatus(HttpStatus.LOCKED, () -> service.authenticate(login(PASSWORD)));

        // After 15 minutes the lock ends and the correct password works again.
        clock.set(NOW.plus(Duration.ofMinutes(15)));
        AuthService.LoginResult result = service.authenticate(login(PASSWORD));
        assertEquals(7L, result.principal().id());
        assertEquals(AccountStatus.ACTIVE, user.getStatus());
        assertEquals(0, user.getFailedAttempts());
    }

    @Test
    void successfulLoginResetsFailureCounter() {
        User user = activeUser();
        when(users.findByEmailForUpdate("a.student@etu.edu.tr")).thenReturn(Optional.of(user));
        assertStatus(HttpStatus.UNAUTHORIZED, () -> service.authenticate(login("Wrong1234")));
        assertEquals(1, user.getFailedAttempts());
        service.authenticate(login(PASSWORD));
        assertEquals(0, user.getFailedAttempts());
    }

    @Test
    void unknownEmailGivesSameGenericMessage() {
        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> service.authenticate(new LoginRequest("nobody@etu.edu.tr", PASSWORD)));
        assertEquals(HttpStatus.UNAUTHORIZED, error.getStatusCode());
        assertEquals(AuthService.INVALID_CREDENTIALS, error.getReason());
    }

    @Test
    void pendingAccountCannotLogIn() {
        User user = pendingUser();
        when(users.findByEmailForUpdate("a.student@etu.edu.tr")).thenReturn(Optional.of(user));
        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> service.authenticate(login(PASSWORD)));
        assertEquals(HttpStatus.FORBIDDEN, error.getStatusCode());
        assertEquals(AuthService.NOT_VERIFIED, error.getReason());
    }

    // ------------------------------------------------------------------ FR-28

    @Test
    void suspensionBlocksLoginAndEndsSessions() {
        User user = activeUser();
        when(users.findByIdForUpdate(7L)).thenReturn(Optional.of(user));
        when(users.findByEmailForUpdate("a.student@etu.edu.tr")).thenReturn(Optional.of(user));

        assertEquals(AccountStatus.SUSPENDED, service.setSuspended(7L, true));
        verify(sessionRevoker).revokeAll(7L);
        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> service.authenticate(login(PASSWORD)));
        assertEquals(AuthService.SUSPENDED, error.getReason());

        assertEquals(AccountStatus.ACTIVE, service.setSuspended(7L, false));
        service.authenticate(login(PASSWORD));
    }

    // ------------------------------------------------------------------ helpers

    private LoginRequest login(String password) {
        return new LoginRequest("a.student@etu.edu.tr", password);
    }

    private User pendingUser() {
        User user = new User("a.student@etu.edu.tr", encoder.encode(PASSWORD), "BlueOwl482");
        ReflectionTestUtils.setField(user, "id", 7L);
        return user;
    }

    private User activeUser() {
        User user = pendingUser();
        user.activate();
        return user;
    }

    private static void assertStatus(HttpStatus expected, Runnable call) {
        ResponseStatusException error = assertThrows(ResponseStatusException.class, call::run);
        assertEquals(expected, error.getStatusCode());
    }

    /** Test clock that can be moved forward. */
    static final class MutableClock extends Clock {
        private Instant now;

        MutableClock(Instant now) { this.now = now; }

        void set(Instant now) { this.now = now; }

        @Override public ZoneOffset getZone() { return ZoneOffset.UTC; }

        @Override public Clock withZone(java.time.ZoneId zone) { return this; }

        @Override public Instant instant() { return now; }
    }
}
