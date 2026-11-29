package com.unihelp.auth;

import java.time.Instant;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/** Look-ups by token hash only; the raw token is never stored (FR-03). */
public interface VerificationTokenRepository extends JpaRepository<VerificationToken, Long> {
    Optional<VerificationToken> findByTokenHash(String tokenHash);

    /** True if the user still has an unused link that has not expired. */
    boolean existsByUserIdAndUsedAtIsNullAndExpiresAtAfter(Long userId, Instant now);

    void deleteByUserId(Long userId);
}
