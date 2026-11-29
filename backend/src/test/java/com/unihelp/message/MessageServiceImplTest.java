package com.unihelp.message;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.unihelp.auth.UserQuery;
import com.unihelp.message.dto.ConversationDto;
import com.unihelp.message.dto.ConversationSummaryDto;
import com.unihelp.message.dto.MessageDto;
import com.unihelp.message.dto.SendMessageRequest;
import com.unihelp.message.dto.StartConversationRequest;
import com.unihelp.post.PostQuery;
import com.unihelp.post.PostQuery.PostSummary;
import com.unihelp.post.PostStatus;
import java.util.Base64;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

/** Unit tests of the UC3 messaging rules (FR-12, FR-19, FR-20, FR-21, NFR-02). */
@ExtendWith(MockitoExtension.class)
class MessageServiceImplTest {

    private static final long AUTHOR = 1L;
    private static final long STUDENT = 2L;
    private static final long STRANGER = 3L;
    private static final long POST = 42L;

    @Mock private ConversationRepository conversations;
    @Mock private MessageRepository messages;
    @Mock private PostQuery postQuery;
    @Mock private UserQuery userQuery;

    private final AesGcmMessageEncryptor encryptor =
            new AesGcmMessageEncryptor(Base64.getEncoder().encodeToString(new byte[32]));
    private MessageServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new MessageServiceImpl(conversations, messages, encryptor, postQuery, userQuery);
    }

    private void postIs(PostStatus status) {
        when(postQuery.getPostSummary(POST)).thenReturn(new PostSummary(POST, AUTHOR, "Lost blue umbrella", status));
    }

    private void aliasesAvailable() {
        lenient().when(userQuery.getDisplayAlias(AUTHOR)).thenReturn("BlueOwl482");
        lenient().when(userQuery.getDisplayAlias(STUDENT)).thenReturn("GreenFox107");
    }

    private Conversation conversation(long id) {
        Conversation c = new Conversation(POST, STUDENT, AUTHOR);
        ReflectionTestUtils.setField(c, "id", id);
        return c;
    }

    private Message stored(Conversation c, long sender, String text, long id) {
        MessageEncryptor.EncryptedContent e = encryptor.encrypt(text);
        Message m = new Message(c, sender, e.ciphertext(), e.iv());
        ReflectionTestUtils.setField(m, "id", id);
        return m;
    }

    private void saveReturnsArgumentWithId() {
        when(messages.save(any(Message.class))).thenAnswer(inv -> {
            Message m = inv.getArgument(0);
            ReflectionTestUtils.setField(m, "id", 100L);
            return m;
        });
    }

    private static HttpStatus statusOf(Runnable call) {
        ResponseStatusException e = assertThrows(ResponseStatusException.class, call::run);
        return HttpStatus.valueOf(e.getStatusCode().value());
    }

    private static String reasonOf(Runnable call) {
        return assertThrows(ResponseStatusException.class, call::run).getReason();
    }

    // --- startConversation -------------------------------------------------------------

    @Test
    void startConversationCreatesConversationAndEncryptedFirstMessage() {
        postIs(PostStatus.ACTIVE);
        aliasesAvailable();
        when(conversations.findByPostIdAndInitiatorId(POST, STUDENT)).thenReturn(Optional.empty());
        when(conversations.save(any(Conversation.class))).thenAnswer(inv -> {
            Conversation c = inv.getArgument(0);
            ReflectionTestUtils.setField(c, "id", 7L);
            return c;
        });
        saveReturnsArgumentWithId();

        ConversationDto dto = service.startConversation(POST, STUDENT, new StartConversationRequest("I found it"));

        assertEquals(7L, dto.id());
        assertEquals("Lost blue umbrella", dto.postTitle());
        assertEquals("BlueOwl482", dto.counterpartAlias());
        assertEquals("GreenFox107", dto.firstMessage().senderAlias());
        assertTrue(dto.firstMessage().sentByMe());
        assertEquals("I found it", dto.firstMessage().content());
        verify(messages).save(org.mockito.ArgumentMatchers.argThat(m ->
                !m.getContentCiphertext().contains("I found it")
                        && encryptor.decrypt(new MessageEncryptor.EncryptedContent(
                                m.getContentCiphertext(), m.getContentIv())).equals("I found it")));
    }

    @Test
    void startConversationReusesTheExistingConversationForThePost() {
        postIs(PostStatus.ACTIVE);
        aliasesAvailable();
        Conversation existing = conversation(7L);
        when(conversations.findByPostIdAndInitiatorId(POST, STUDENT)).thenReturn(Optional.of(existing));
        saveReturnsArgumentWithId();

        ConversationDto dto = service.startConversation(POST, STUDENT, new StartConversationRequest("Hi again"));

        assertEquals(7L, dto.id());
        verify(conversations, never()).save(any());
    }

    @Test
    void startConversationOnResolvedPostIsRejected() {
        postIs(PostStatus.RESOLVED);
        assertEquals(HttpStatus.CONFLICT,
                statusOf(() -> service.startConversation(POST, STUDENT, new StartConversationRequest("x"))));
        verify(messages, never()).save(any());
    }

    @Test
    void startConversationOnOwnPostIsRejected() {
        postIs(PostStatus.ACTIVE);
        assertEquals(HttpStatus.CONFLICT,
                statusOf(() -> service.startConversation(POST, AUTHOR, new StartConversationRequest("x"))));
    }

    @Test
    void hiddenOrArchivedOrMissingPostIsNotFound() {
        postIs(PostStatus.HIDDEN);
        assertEquals(HttpStatus.NOT_FOUND,
                statusOf(() -> service.startConversation(POST, STUDENT, new StartConversationRequest("x"))));
        when(postQuery.getPostSummary(POST)).thenReturn(new PostSummary(POST, AUTHOR, "t", PostStatus.ARCHIVED));
        assertEquals(HttpStatus.NOT_FOUND,
                statusOf(() -> service.startConversation(POST, STUDENT, new StartConversationRequest("x"))));
        when(postQuery.getPostSummary(POST)).thenReturn(null);
        assertEquals(HttpStatus.NOT_FOUND,
                statusOf(() -> service.startConversation(POST, STUDENT, new StartConversationRequest("x"))));
    }


    // --- sendMessage -------------------------------------------------------------------

    @Test
    void participantCanSendMessageAndActivityTimeIsUpdated() {
        Conversation c = conversation(7L);
        when(conversations.findById(7L)).thenReturn(Optional.of(c));
        postIs(PostStatus.ACTIVE);
        aliasesAvailable();
        saveReturnsArgumentWithId();

        MessageDto dto = service.sendMessage(7L, AUTHOR, new SendMessageRequest("Thanks!"));

        assertEquals("BlueOwl482", dto.senderAlias());
        assertTrue(dto.sentByMe());
        assertEquals("Thanks!", dto.content());
        assertEquals(dto.sentAt(), c.getLastMessageAt());
    }

    @Test
    void nonParticipantCannotSendOrRead() {
        when(conversations.findById(7L)).thenReturn(Optional.of(conversation(7L)));
        assertEquals(HttpStatus.FORBIDDEN,
                statusOf(() -> service.sendMessage(7L, STRANGER, new SendMessageRequest("x"))));
        assertEquals(HttpStatus.FORBIDDEN, statusOf(() -> service.getMessages(7L, STRANGER)));
        verify(messages, never()).save(any());
    }

    @Test
    void unknownConversationIsNotFound() {
        when(conversations.findById(99L)).thenReturn(Optional.empty());
        assertEquals(HttpStatus.NOT_FOUND,
                statusOf(() -> service.sendMessage(99L, STUDENT, new SendMessageRequest("x"))));
    }

    @Test
    void resolvedPostDoesNotAcceptNewMessages() {
        when(conversations.findById(7L)).thenReturn(Optional.of(conversation(7L)));
        postIs(PostStatus.RESOLVED);
        assertEquals(HttpStatus.CONFLICT,
                statusOf(() -> service.sendMessage(7L, STUDENT, new SendMessageRequest("x"))));
        verify(messages, never()).save(any());
    }

    @Test
    void resolvedPostErrorUsesTheTextTheFrontendTranslates() {
        when(conversations.findById(7L)).thenReturn(Optional.of(conversation(7L)));
        postIs(PostStatus.RESOLVED);
        assertEquals("This post is Resolved and no longer accepts new messages.",
                reasonOf(() -> service.sendMessage(7L, STUDENT, new SendMessageRequest("x"))));
        assertEquals("This post is Resolved and no longer accepts new messages.",
                reasonOf(() -> service.startConversation(POST, STUDENT, new StartConversationRequest("x"))));
    }

    @Test
    void hiddenPostInExistingConversationRejectsMessagesWithoutLocaleIssues() {
        when(conversations.findById(7L)).thenReturn(Optional.of(conversation(7L)));
        postIs(PostStatus.HIDDEN);
        java.util.Locale original = java.util.Locale.getDefault();
        try {
            java.util.Locale.setDefault(java.util.Locale.forLanguageTag("tr-TR"));
            assertEquals("This post is no longer available for messages.",
                    reasonOf(() -> service.sendMessage(7L, STUDENT, new SendMessageRequest("x"))));
        } finally {
            java.util.Locale.setDefault(original);
        }
    }

    // --- getMessages / listConversations -----------------------------------------------

    @Test
    void openingConversationDecryptsAndMarksIncomingMessagesRead() {
        Conversation c = conversation(7L);
        Message incoming = stored(c, AUTHOR, "Where can we meet?", 1L);
        Message own = stored(c, STUDENT, "Library entrance", 2L);
        when(conversations.findById(7L)).thenReturn(Optional.of(c));
        when(messages.findByConversationIdOrderBySentAtAsc(7L)).thenReturn(List.of(incoming, own));
        aliasesAvailable();

        List<MessageDto> result = service.getMessages(7L, STUDENT);

        assertEquals(List.of("Where can we meet?", "Library entrance"),
                result.stream().map(MessageDto::content).toList());
        assertFalse(result.get(0).sentByMe());
        assertTrue(result.get(1).sentByMe());
        assertNotNull(incoming.getReadAt());
        assertNull(own.getReadAt());
    }

    @Test
    void listShowsCounterpartAliasPreviewAndUnreadCountForEachSide() {
        Conversation c = conversation(7L);
        when(conversations.findAllForParticipant(STUDENT)).thenReturn(List.of(c));
        when(conversations.findAllForParticipant(AUTHOR)).thenReturn(List.of(c));
        when(messages.findFirstByConversationIdOrderBySentAtDesc(7L))
                .thenReturn(stored(c, STUDENT, "x".repeat(200), 1L));
        when(messages.countUnread(7L, STUDENT)).thenReturn(0L);
        when(messages.countUnread(7L, AUTHOR)).thenReturn(3L);
        postIs(PostStatus.ACTIVE);
        aliasesAvailable();

        ConversationSummaryDto forStudent = service.listConversations(STUDENT).get(0);
        ConversationSummaryDto forAuthor = service.listConversations(AUTHOR).get(0);

        assertEquals("BlueOwl482", forStudent.counterpartAlias());
        assertEquals("GreenFox107", forAuthor.counterpartAlias());
        assertEquals(0L, forStudent.unreadCount());
        assertEquals(3L, forAuthor.unreadCount());
        assertEquals(MessageServiceImpl.PREVIEW_LENGTH + 1, forStudent.lastMessagePreview().length());
        assertEquals("Lost blue umbrella", forStudent.postTitle());
    }

    @Test
    void conversationWithoutMessagesHasNoPreview() {
        Conversation c = conversation(7L);
        when(conversations.findAllForParticipant(STUDENT)).thenReturn(List.of(c));
        when(messages.findFirstByConversationIdOrderBySentAtDesc(7L)).thenReturn(null);
        postIs(PostStatus.ACTIVE);
        aliasesAvailable();
        assertNull(service.listConversations(STUDENT).get(0).lastMessagePreview());
    }
}
