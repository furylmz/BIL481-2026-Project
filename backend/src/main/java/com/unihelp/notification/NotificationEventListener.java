package com.unihelp.notification;

import com.unihelp.auth.VerificationMailRequested;
import com.unihelp.message.NewMessageEvent;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Sends e-mails only AFTER the causing transaction has committed: no verification link for a
 * rolled-back registration (FR-03) and no notification for a message that was not stored (FR-22).
 */
@Component
public class NotificationEventListener {

    private final MailGateway mail;
    private final NotificationService notifications;
    private final String appBaseUrl;

    public NotificationEventListener(MailGateway mail, NotificationService notifications,
                                     @Value("${unihelp.mail.app-base-url:http://localhost:8081}") String appBaseUrl) {
        this.mail = mail;
        this.notifications = notifications;
        this.appBaseUrl = NotificationServiceImpl.stripTrailingSlash(appBaseUrl);
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onVerificationMailRequested(VerificationMailRequested event) {
        String link = appBaseUrl + "/verify?token=" + URLEncoder.encode(event.rawToken(), StandardCharsets.UTF_8);
        mail.send(event.email(), "UniHelp: verify your university e-mail",
                "Welcome to UniHelp!\n\n"
                        + "Please verify your e-mail address within 24 hours by opening this link:\n"
                        + link + "\n\n"
                        + "If you did not register, you can ignore this e-mail.");
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onNewMessage(NewMessageEvent event) {
        notifications.notifyNewMessage(event.recipientId(), event.conversationId());
    }
}
