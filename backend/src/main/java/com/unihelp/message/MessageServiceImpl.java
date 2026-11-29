package com.unihelp.message;

import com.unihelp.auth.UserQuery;
import com.unihelp.message.MessageEncryptor.EncryptedContent;
import com.unihelp.message.dto.ConversationDto;
import com.unihelp.message.dto.ConversationSummaryDto;
import com.unihelp.message.dto.MessageDto;
import com.unihelp.message.dto.SendMessageRequest;
import com.unihelp.message.dto.StartConversationRequest;
import com.unihelp.post.PostQuery;
import com.unihelp.post.PostQuery.PostSummary;
import com.unihelp.post.PostStatus;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Messaging business rules (UC3).
 *
 * <p>Post data and display aliases come from the post and auth modules through {@link PostQuery}
 * and {@link UserQuery}; this module never loads the {@code User} entity, so e-mail addresses
 * cannot reach a messaging response (FR-20, NFR-04).</p>
 *
 * <p>Message text is encrypted right before saving and decrypted right after loading (NFR-02).</p>
 */
@Service
public class MessageServiceImpl implements MessageService {

    static final int PREVIEW_LENGTH = 80;

    /** Exact text expected by the frontend error map (frontend/src/i18n/translations.js), FR-12. */
    static final String RESOLVED_POST_MESSAGE = "This post is Resolved and no longer accepts new messages.";
    static final String UNAVAILABLE_POST_MESSAGE = "This post is no longer available for messages.";

    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final MessageEncryptor messageEncryptor;
    private final PostQuery postQuery;
    private final UserQuery userQuery;
    /** Notifies the recipient by e-mail after commit (FR-22, notification module T3.7). */
    private final ApplicationEventPublisher events;

    /** Constructor without notifications, used by unit tests. */
    public MessageServiceImpl(ConversationRepository conversationRepository,
                              MessageRepository messageRepository,
                              MessageEncryptor messageEncryptor,
                              PostQuery postQuery,
                              UserQuery userQuery) {
        this(conversationRepository, messageRepository, messageEncryptor, postQuery, userQuery, event -> { });
    }

    @Autowired
    public MessageServiceImpl(ConversationRepository conversationRepository,
                              MessageRepository messageRepository,
                              MessageEncryptor messageEncryptor,
                              PostQuery postQuery,
                              UserQuery userQuery,
                              ApplicationEventPublisher events) {
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.messageEncryptor = messageEncryptor;
        this.postQuery = postQuery;
        this.userQuery = userQuery;
        this.events = events;
    }

    @Override
    @Transactional
    public ConversationDto startConversation(Long postId, Long currentUserId, StartConversationRequest request) {
        PostSummary post = findPost(postId);
        if (post.status() == PostStatus.HIDDEN || post.status() == PostStatus.ARCHIVED) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found");
        }
        if (post.status() == PostStatus.RESOLVED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, RESOLVED_POST_MESSAGE);
        }
        if (post.authorId().equals(currentUserId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You cannot start a conversation on your own post");
        }

        // One conversation per (post, initiator): reuse it instead of opening a duplicate (FR-19).
        Conversation conversation = conversationRepository
                .findByPostIdAndInitiatorId(postId, currentUserId)
                .orElseGet(() -> conversationRepository.save(
                        new Conversation(postId, currentUserId, post.authorId())));

        Message message = storeMessage(conversation, currentUserId, request.content());
        Map<Long, String> aliases = new HashMap<>();
        return new ConversationDto(
                conversation.getId(),
                postId,
                post.title(),
                alias(post.authorId(), aliases),
                conversation.getCreatedAt(),
                toDto(message, request.content(), currentUserId, aliases));
    }

    @Override
    @Transactional(readOnly = true)
    public List<ConversationSummaryDto> listConversations(Long currentUserId) {
        Map<Long, String> aliases = new HashMap<>();
        return conversationRepository.findAllForParticipant(currentUserId).stream()
                .map(conversation -> toSummary(conversation, currentUserId, aliases))
                .toList();
    }

    @Override
    @Transactional
    public List<MessageDto> getMessages(Long conversationId, Long currentUserId) {
        Conversation conversation = findConversationFor(conversationId, currentUserId);
        Instant now = Instant.now();
        Map<Long, String> aliases = new HashMap<>();
        return messageRepository.findByConversationIdOrderBySentAtAsc(conversation.getId()).stream()
                .map(message -> {
                    // Opening the conversation reads the other participant's messages (FR-21).
                    if (!message.getSenderId().equals(currentUserId) && message.getReadAt() == null) {
                        message.markRead(now);
                    }
                    return toDto(message, decrypt(message), currentUserId, aliases);
                })
                .toList();
    }

    @Override
    @Transactional
    public MessageDto sendMessage(Long conversationId, Long currentUserId, SendMessageRequest request) {
        Conversation conversation = findConversationFor(conversationId, currentUserId);
        PostStatus status = findPost(conversation.getPostId()).status();
        if (status == PostStatus.RESOLVED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, RESOLVED_POST_MESSAGE);
        }
        if (status != PostStatus.ACTIVE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, UNAVAILABLE_POST_MESSAGE);
        }
        Message message = storeMessage(conversation, currentUserId, request.content());
        return toDto(message, request.content(), currentUserId, new HashMap<>());
    }

    private Message storeMessage(Conversation conversation, Long senderId, String plainText) {
        EncryptedContent encrypted = messageEncryptor.encrypt(plainText);
        Message message = messageRepository.save(
                new Message(conversation, senderId, encrypted.ciphertext(), encrypted.iv()));
        conversation.setLastMessageAt(message.getSentAt());
        Long recipientId = senderId.equals(conversation.getInitiatorId())
                ? conversation.getAuthorId()
                : conversation.getInitiatorId();
        events.publishEvent(new NewMessageEvent(conversation.getId(), recipientId));
        return message;
    }

    /** Loads the conversation and enforces that only its two participants can use it (FR-19). */
    private Conversation findConversationFor(Long conversationId, Long currentUserId) {
        Conversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Conversation not found"));
        if (!conversation.isParticipant(currentUserId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a participant of this conversation");
        }
        return conversation;
    }

    private ConversationSummaryDto toSummary(Conversation conversation, Long currentUserId,
                                             Map<Long, String> aliases) {
        Long counterpartId = conversation.getInitiatorId().equals(currentUserId)
                ? conversation.getAuthorId()
                : conversation.getInitiatorId();
        Message last = messageRepository.findFirstByConversationIdOrderBySentAtDesc(conversation.getId());
        return new ConversationSummaryDto(
                conversation.getId(),
                conversation.getPostId(),
                findPost(conversation.getPostId()).title(),
                alias(counterpartId, aliases),
                last == null ? null : preview(decrypt(last)),
                conversation.getLastMessageAt(),
                messageRepository.countUnread(conversation.getId(), currentUserId));
    }

    private MessageDto toDto(Message message, String plainText, Long currentUserId, Map<Long, String> aliases) {
        return new MessageDto(
                message.getId(),
                message.getConversation().getId(),
                alias(message.getSenderId(), aliases),
                message.getSenderId().equals(currentUserId),
                plainText,
                message.getSentAt());
    }

    private String decrypt(Message message) {
        return messageEncryptor.decrypt(new EncryptedContent(message.getContentCiphertext(), message.getContentIv()));
    }

    static String preview(String text) {
        return text.length() <= PREVIEW_LENGTH ? text : text.substring(0, PREVIEW_LENGTH) + "…";
    }

    private PostSummary findPost(Long postId) {
        PostSummary post = postQuery.getPostSummary(postId);
        if (post == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found");
        }
        return post;
    }

    /** Display alias only (FR-20); cached per request so each user is looked up once. */
    private String alias(Long userId, Map<Long, String> cache) {
        return cache.computeIfAbsent(userId, id -> userQuery.getDisplayAlias(id));
    }

}
