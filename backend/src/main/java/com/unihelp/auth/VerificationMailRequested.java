package com.unihelp.auth;

/**
 * Published by registration; the notification module sends the e-mail after the transaction
 * commits, so no link is sent for a registration that was rolled back (FR-03).
 */
public record VerificationMailRequested(String email, String rawToken) {
}
