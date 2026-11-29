package com.unihelp.notification;

import com.unihelp.auth.NotificationAddressQuery;
import java.time.Clock;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * T3.7 implementation. The 30-minute limit is kept in memory per (recipient, conversation);
 * after a restart at most one extra e-mail can be sent, which is acceptable for FR-22.
 */
@Service
public class NotificationServiceImpl implements NotificationService {

    private final NotificationAddressQuery addresses;
    private final MailGateway mail;
    private final String appBaseUrl;
    private final Clock clock;
    private final Map<String, Instant> lastMessageMail = new ConcurrentHashMap<>();

    @Autowired
    public NotificationServiceImpl(NotificationAddressQuery addresses, MailGateway mail,
                                   @Value("${unihelp.mail.app-base-url:http://localhost:8081}") String appBaseUrl) {
        this(addresses, mail, appBaseUrl, Clock.systemUTC());
    }

    NotificationServiceImpl(NotificationAddressQuery addresses, MailGateway mail, String appBaseUrl, Clock clock) {
        this.addresses = addresses;
        this.mail = mail;
        this.appBaseUrl = stripTrailingSlash(appBaseUrl);
        this.clock = clock;
    }

    @Override
    public boolean notifyNewMessage(Long recipientId, Long conversationId) {
        Optional<String> address = addresses.findNotificationAddress(recipientId);
        if (address.isEmpty()) {
            return false; // notifications off (FR-23) or unknown user
        }
        Instant now = clock.instant();
        String key = recipientId + ":" + conversationId;
        boolean[] due = {false};
        lastMessageMail.compute(key, (k, last) -> {
            if (last == null || !last.plus(NEW_MESSAGE_INTERVAL).isAfter(now)) {
                due[0] = true;
                return now;
            }
            return last;
        });
        if (!due[0]) {
            return false;
        }
        return mail.send(address.get(), "UniHelp: you have a new message",
                "You have a new message in one of your UniHelp conversations.\n\n"
                        + "Open the conversation: " + appBaseUrl + "/conversations/" + conversationId + "\n\n"
                        + "You can turn e-mail notifications off in your profile settings.");
    }

    @Override
    public boolean notifyModerationAction(Long userId, String description) {
        return addresses.findNotificationAddress(userId)
                .map(to -> mail.send(to, "UniHelp: an administrator reviewed your content",
                        "An administrator took the following action: " + description + "\n\n"
                                + "If you have questions, please contact the UniHelp team.\n\n"
                                + "You can turn e-mail notifications off in your profile settings."))
                .orElse(false);
    }

    static String stripTrailingSlash(String url) {
        return url != null && url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
    }
}
