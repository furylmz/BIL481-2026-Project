package com.unihelp.auth;

import java.util.Optional;

/**
 * Internal boundary for the notification module (T3.7). The e-mail address is returned only
 * to send a notification to its owner and only if the owner has notifications turned on
 * (FR-22, FR-23). It is never put into an API response or shown to another user (NFR-04).
 */
public interface NotificationAddressQuery {
    Optional<String> findNotificationAddress(Long userId);
}
