package com.unihelp.notification;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

/**
 * Sends plain-text e-mails over SMTP when {@code unihelp.mail.enabled=true}. Without SMTP
 * (local demo) the e-mail is written to the log instead, with the recipient masked, so the
 * verification link can still be used (Deployment Plan §3.5.1). Failures are logged and never
 * break the request that caused the e-mail.
 */
@Component
public class MailGateway {

    private static final Logger log = LoggerFactory.getLogger(MailGateway.class);

    private final ObjectProvider<JavaMailSender> mailSender;
    private final boolean enabled;
    private final String from;

    public MailGateway(ObjectProvider<JavaMailSender> mailSender,
                       @Value("${unihelp.mail.enabled:false}") boolean enabled,
                       @Value("${unihelp.mail.from:UniHelp <no-reply@unihelp.local>}") String from) {
        this.mailSender = mailSender;
        this.enabled = enabled;
        this.from = from;
    }

    /** Returns true if the e-mail was handed to the SMTP server. */
    public boolean send(String to, String subject, String body) {
        JavaMailSender sender = mailSender.getIfAvailable();
        if (!enabled || sender == null) {
            log.info("E-mail not sent (SMTP disabled). To: {} | Subject: {}\n{}", mask(to), subject, body);
            return false;
        }
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(to);
        message.setSubject(subject);
        message.setText(body);
        try {
            sender.send(message);
            log.info("E-mail sent to {} ({})", mask(to), subject);
            return true;
        } catch (MailException e) {
            log.warn("E-mail to {} could not be sent: {}", mask(to), e.getMessage());
            return false;
        }
    }

    /** a.student@etu.edu.tr → a***@etu.edu.tr: full addresses are not written to logs (NFR-04). */
    static String mask(String email) {
        int at = email == null ? -1 : email.indexOf('@');
        if (at <= 0) {
            return "***";
        }
        return email.charAt(0) + "***" + email.substring(at);
    }
}
