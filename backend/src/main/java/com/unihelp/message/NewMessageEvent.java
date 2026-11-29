package com.unihelp.message;

/**
 * Published when a message is stored; the notification module e-mails the recipient after the
 * transaction commits (FR-22). Contains ids only, never message content (NFR-02, NFR-04).
 */
public record NewMessageEvent(Long conversationId, Long recipientId) {
}
