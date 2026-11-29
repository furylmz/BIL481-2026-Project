package com.unihelp.auth;

import com.unihelp.auth.dto.AccountDto;
import com.unihelp.auth.dto.LoginRequest;
import com.unihelp.auth.dto.MessageResponse;
import com.unihelp.auth.dto.RegisterRequest;
import com.unihelp.auth.security.AuthenticatedUser;
import java.time.Duration;

/**
 * UC1 contract (T3.1, Design Document §2.2.1, §2.3.1).
 * <ul>
 *   <li>register: e-mail domain must be on the allowed-domain list, otherwise 400
 *       "A verified university e-mail address is required" and no user row (FR-01);
 *       password policy and duplicate e-mail check (FR-02); BCrypt hash (NFR-02);
 *       unique generated alias (FR-04); PENDING account and 24-hour verification link (FR-03).</li>
 *   <li>verify: single-use token, expires 24 hours after registration; PENDING → ACTIVE.</li>
 *   <li>login: PENDING/SUSPENDED accounts cannot log in; 5 consecutive failures lock the
 *       account for 15 minutes (FR-05, FR-28).</li>
 * </ul>
 * Responses expose the e-mail address only in the caller's own {@link AccountDto}.
 */
public interface AuthService extends UserQuery {
    /** Lock threshold and duration for FR-05. */
    int MAX_FAILED_ATTEMPTS = 5;
    Duration LOCK_DURATION = Duration.ofMinutes(15);
    /** Verification link lifetime for FR-03. */
    Duration VERIFICATION_TOKEN_TTL = Duration.ofHours(24);

    /** User-facing messages; the frontend translates these exact texts (translations.js). */
    String DOMAIN_NOT_ALLOWED = "A verified university e-mail address is required";
    String EMAIL_TAKEN = "E-mail address is already registered";
    String REGISTERED = "Verification e-mail sent. Please check your inbox.";
    String VERIFIED = "E-mail verified. You can now log in.";
    String INVALID_TOKEN = "This verification link is invalid or has already been used.";
    String EXPIRED_TOKEN = "This verification link has expired. Please register again.";
    String INVALID_CREDENTIALS = "Invalid e-mail or password";
    String NOT_VERIFIED = "Please verify your e-mail address first";
    String SUSPENDED = "Your account is suspended";
    String LOCKED = "Account locked. Try again in 15 minutes.";

    MessageResponse register(RegisterRequest request);

    MessageResponse verify(String token);

    /** Returns the authenticated user's own profile; the controller then creates the session. */
    default AccountDto login(LoginRequest request) {
        return authenticate(request).account();
    }

    /** Checks the credentials and lockout rules; the principal is stored in the new session. */
    LoginResult authenticate(LoginRequest request);

    /** Own profile of the authenticated user. */
    AccountDto getOwnAccount(Long currentUserId);

    /** Profile setting for e-mail notifications (FR-23); returns the updated own profile. */
    AccountDto setNotificationsEnabled(Long currentUserId, boolean enabled);

    /**
     * Called by the admin module (FR-28): ACTIVE/LOCKED → SUSPENDED and every open session of the
     * user is deleted; SUSPENDED → ACTIVE on unsuspend. Repeating the current state is a no-op.
     * 404 for an unknown user, 409 for a PENDING or ADMIN account.
     */
    AccountStatus setSuspended(Long userId, boolean suspended);

    /** Successful login: the session principal plus the caller's own profile. */
    record LoginResult(AuthenticatedUser principal, AccountDto account) { }
}
