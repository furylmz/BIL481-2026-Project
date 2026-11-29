package com.unihelp.auth;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Duration;
import java.time.Instant;

/**
 * Account record for FR-01–FR-05 and FR-28. Never serialize this entity as an API response.
 * email and passwordHash never leave the auth module; other modules receive only the
 * display alias through {@link UserQuery} (FR-04, FR-20, NFR-04).
 */
@Entity
@Table(name = "users")
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Normalized (trimmed, lower-case) university e-mail address. */
    @Column(nullable = false, unique = true, length = 254)
    private String email;

    /** Salted BCrypt hash; the plain password is never stored or logged (NFR-02). */
    @Column(name = "password_hash", nullable = false, length = 255)
    private String passwordHash;

    @Column(name = "display_alias", nullable = false, unique = true, length = 64)
    private String displayAlias;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Role role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private AccountStatus status;

    /** Consecutive failed logins; reset to 0 by a successful login or when a lock expires. */
    @Column(name = "failed_login_attempts", nullable = false)
    private int failedAttempts;

    /** End of the 15-minute lock; null unless status is LOCKED. */
    @Column(name = "locked_until")
    private Instant lockedUntil;

    @Column(name = "notifications_enabled", nullable = false)
    private boolean notificationsEnabled;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected User() {
        // JPA
    }

    /** New self-registered student: PENDING until the e-mail address is verified (FR-03). */
    public User(String email, String passwordHash, String displayAlias) {
        this.email = email;
        this.passwordHash = passwordHash;
        this.displayAlias = displayAlias;
        this.role = Role.STUDENT;
        this.status = AccountStatus.PENDING;
        this.failedAttempts = 0;
        this.notificationsEnabled = true;
        this.createdAt = Instant.now();
    }

    /** Administrator account created by the system owner at start-up; active without verification. */
    public static User administrator(String email, String passwordHash, String displayAlias) {
        User admin = new User(email, passwordHash, displayAlias);
        admin.role = Role.ADMIN;
        admin.status = AccountStatus.ACTIVE;
        return admin;
    }

    /** PENDING → ACTIVE after the verification link is used (FR-03). */
    public void activate() {
        if (status == AccountStatus.PENDING) {
            status = AccountStatus.ACTIVE;
        }
    }

    /** True while a 15-minute lock is still running (FR-05). */
    public boolean isLockedAt(Instant now) {
        return status == AccountStatus.LOCKED && lockedUntil != null && lockedUntil.isAfter(now);
    }

    /** An expired lock ends: back to ACTIVE with a fresh failure counter (FR-05). */
    public void releaseExpiredLock(Instant now) {
        if (status == AccountStatus.LOCKED && !isLockedAt(now)) {
            status = AccountStatus.ACTIVE;
            lockedUntil = null;
            failedAttempts = 0;
        }
    }

    /**
     * Counts one wrong password. The maxAttempts-th consecutive failure locks the account until
     * now + lockDuration (FR-05). Returns true if this failure locked the account.
     */
    public boolean recordFailedLogin(Instant now, int maxAttempts, Duration lockDuration) {
        failedAttempts++;
        if (failedAttempts >= maxAttempts) {
            status = AccountStatus.LOCKED;
            lockedUntil = now.plus(lockDuration);
            return true;
        }
        return false;
    }

    /** A correct password resets the failure counter (FR-05). */
    public void recordSuccessfulLogin() {
        failedAttempts = 0;
        lockedUntil = null;
    }

    /** ACTIVE/LOCKED → SUSPENDED by an administrator (FR-28). */
    public void suspend() {
        status = AccountStatus.SUSPENDED;
        lockedUntil = null;
    }

    /** SUSPENDED → ACTIVE with a fresh failure counter (FR-28). */
    public void unsuspend() {
        if (status == AccountStatus.SUSPENDED) {
            status = AccountStatus.ACTIVE;
            failedAttempts = 0;
            lockedUntil = null;
        }
    }

    /** E-mail notification setting in the profile (FR-23). */
    public void setNotificationsEnabled(boolean notificationsEnabled) {
        this.notificationsEnabled = notificationsEnabled;
    }

    public Long getId() { return id; }
    public String getEmail() { return email; }
    public String getPasswordHash() { return passwordHash; }
    public String getDisplayAlias() { return displayAlias; }
    public Role getRole() { return role; }
    public AccountStatus getStatus() { return status; }
    public int getFailedAttempts() { return failedAttempts; }
    public Instant getLockedUntil() { return lockedUntil; }
    public boolean isNotificationsEnabled() { return notificationsEnabled; }
    public Instant getCreatedAt() { return createdAt; }
}
