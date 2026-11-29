package com.unihelp.message;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.unihelp.auth.AuthService;
import com.unihelp.message.dto.ConversationDto;
import com.unihelp.message.dto.SendMessageRequest;
import com.unihelp.message.dto.StartConversationRequest;
import com.unihelp.post.PostService;
import com.unihelp.post.PostQuery.PostSummary;
import com.unihelp.post.PostStatus;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

/**
 * TC-04 (QA Plan) at service level with the real database and the real AES-256-GCM encryptor:
 * <ul>
 *   <li>no conversation/message response contains an e-mail address or an e-mail field (FR-20, NFR-04);</li>
 *   <li>the messages table stores ciphertext only, never the plain text (NFR-02).</li>
 * </ul>
 * The post and auth modules are replaced by mocks that behave like their contracts.
 */
@SpringBootTest
class MessagingPrivacyIntegrationTest {

    private static final Pattern EMAIL = Pattern.compile("[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}");
    private static final long AUTHOR = 1L;
    private static final long STUDENT = 2L;

    @Autowired private MessageService service;
    @Autowired private ObjectMapper json;
    @Autowired private JdbcTemplate jdbc;
    // AuthService/PostService are the beans behind UserQuery/PostQuery; mocking them keeps the
    // rest of the context intact while those modules are still stubs.
    @MockitoBean private PostService postQuery;
    @MockitoBean private AuthService userQuery;

    @BeforeEach
    void setUp() {
        jdbc.update("delete from messages");
        jdbc.update("delete from conversations");
        when(postQuery.getPostSummary(42L)).thenReturn(new PostSummary(42L, AUTHOR, "Lost blue umbrella", PostStatus.ACTIVE));
        when(userQuery.getDisplayAlias(AUTHOR)).thenReturn("BlueOwl482");
        when(userQuery.getDisplayAlias(STUDENT)).thenReturn("GreenFox107");
    }

    @Test
    void conversationAndMessageResponsesContainNoEmailAddress() throws Exception {
        ConversationDto started = service.startConversation(42L, STUDENT,
                new StartConversationRequest("Hi, I think I found your umbrella."));
        service.sendMessage(started.id(), STUDENT, new SendMessageRequest("I can bring it to the library at 14:00."));

        List<Object> responses = List.of(
                started,
                service.listConversations(STUDENT),
                service.listConversations(AUTHOR),
                service.getMessages(started.id(), AUTHOR));

        for (Object response : responses) {
            String body = json.writeValueAsString(response);
            assertFalse(EMAIL.matcher(body).find(), "e-mail address in response: " + body);
            assertFalse(body.toLowerCase(Locale.ROOT).contains("mail\""), "e-mail field in response: " + body);
        }
        assertEquals("BlueOwl482", service.listConversations(STUDENT).get(0).counterpartAlias());
        assertEquals("GreenFox107", service.listConversations(AUTHOR).get(0).counterpartAlias());
    }

    @Test
    void messagesTableStoresCiphertextOnly() {
        String secret = "Meet me at the library entrance";
        service.startConversation(42L, STUDENT, new StartConversationRequest(secret));

        List<String> stored = jdbc.queryForList("select content_ciphertext from messages", String.class);
        assertEquals(1, stored.size());
        assertFalse(stored.get(0).contains("library"));
        assertEquals(secret, service.getMessages(
                service.listConversations(STUDENT).get(0).id(), AUTHOR).get(0).content());
    }
}
