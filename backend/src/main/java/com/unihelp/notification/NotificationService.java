package com.unihelp.notification;

/**
 * E-mail notifications (T3.7, FR-22, FR-23). Every method checks the recipient's notification
 * setting; when it is off, nothing is sent. Notification texts never contain the other user's
 * e-mail address or the message content, only a short text and a link (NFR-02, NFR-04).
 */
public interface NotificationService {

    /** At most one e-mail per recipient and conversation every 30 minutes (FR-22). */
    java.time.Duration NEW_MESSAGE_INTERVAL = java.time.Duration.ofMinutes(30);

    /** A new message arrived in one of the recipient's conversations. Returns true if an e-mail was sent. */
    boolean notifyNewMessage(Long recipientId, Long conversationId);

    /**
     * An administrator acted on the user's post or account (FR-22), e.g. a post was removed or
     * the account was suspended. Called by the admin module (T3.10).
     */
    boolean notifyModerationAction(Long userId, String description);
}
