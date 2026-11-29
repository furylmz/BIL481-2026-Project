package com.unihelp.notification;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.unihelp.auth.NotificationAddressQuery;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** FR-22 (at most one e-mail per conversation every 30 minutes) and FR-23 (setting off → no e-mail). */
class NotificationServiceImplTest {

    private static final Instant NOW = Instant.parse("2026-11-29T10:00:00Z");

    private final NotificationAddressQuery addresses = mock(NotificationAddressQuery.class);
    private final MailGateway mail = mock(MailGateway.class);

    @BeforeEach
    void setUp() {
        when(mail.send(anyString(), anyString(), anyString())).thenReturn(true);
    }

    @Test
    void newMessageMailIsThrottledPerConversation() {
        when(addresses.findNotificationAddress(2L)).thenReturn(Optional.of("b@etu.edu.tr"));
        NotificationServiceImpl first = service(NOW);

        assertTrue(first.notifyNewMessage(2L, 5L));
        assertFalse(first.notifyNewMessage(2L, 5L));
        assertTrue(first.notifyNewMessage(2L, 6L)); // other conversation
        verify(mail, times(2)).send(eq("b@etu.edu.tr"), anyString(), anyString());
    }

    @Test
    void newMessageMailIsSentAgainAfter30Minutes() {
        when(addresses.findNotificationAddress(2L)).thenReturn(Optional.of("b@etu.edu.tr"));
        MovableClock clock = new MovableClock(NOW);
        NotificationServiceImpl service = new NotificationServiceImpl(addresses, mail, "http://app/", clock);
        assertTrue(service.notifyNewMessage(2L, 5L));
        clock.now = NOW.plus(Duration.ofMinutes(29));
        assertFalse(service.notifyNewMessage(2L, 5L));
        clock.now = NOW.plus(Duration.ofMinutes(30));
        assertTrue(service.notifyNewMessage(2L, 5L));
    }

    @Test
    void nothingIsSentWhenNotificationsAreOff() {
        when(addresses.findNotificationAddress(3L)).thenReturn(Optional.empty());
        NotificationServiceImpl service = service(NOW);
        assertFalse(service.notifyNewMessage(3L, 5L));
        assertFalse(service.notifyModerationAction(3L, "Your post was removed."));
        verify(mail, never()).send(anyString(), anyString(), anyString());
    }

    @Test
    void emailAddressIsMaskedInLogs() {
        assertEquals("a***@etu.edu.tr", MailGateway.mask("a.student@etu.edu.tr"));
        assertEquals("***", MailGateway.mask(null));
    }

    private NotificationServiceImpl service(Instant now) {
        return new NotificationServiceImpl(addresses, mail, "http://app", new MovableClock(now));
    }

    static final class MovableClock extends Clock {
        Instant now;

        MovableClock(Instant now) { this.now = now; }

        @Override public ZoneOffset getZone() { return ZoneOffset.UTC; }

        @Override public Clock withZone(java.time.ZoneId zone) { return this; }

        @Override public Instant instant() { return now; }
    }
}
