package com.unihelp.message;

import com.unihelp.message.dto.ConversationDto;
import com.unihelp.message.dto.ConversationSummaryDto;
import com.unihelp.message.dto.MessageDto;
import com.unihelp.message.dto.SendMessageRequest;
import com.unihelp.message.dto.StartConversationRequest;
import java.util.List;

/**
 * Business operations of the messaging module (UC3, FR-19 - FR-21).
 * All returned DTOs carry display aliases only, never e-mail addresses (FR-20, NFR-04).
 * Errors are reported as {@link org.springframework.web.server.ResponseStatusException}:
 * 404 unknown post/conversation, 403 not a participant, 409 post not open for messages.
 */
public interface MessageService {

    /**
     * Starts (or reuses) a conversation between the current user and the author of the post
     * and stores the first message.
     * 404 if the post does not exist or is hidden/archived; 409 if it is Resolved (FR-12)
     * or the current user is the author.
     */
    ConversationDto startConversation(Long postId, Long currentUserId, StartConversationRequest request);

    /** Lists the current user's conversations with the unread counter, newest activity first (FR-21). */
    List<ConversationSummaryDto> listConversations(Long currentUserId);

    /**
     * Returns the messages of a conversation, oldest first, and marks the messages sent by the
     * other participant as read (FR-21). 404 unknown conversation; 403 not a participant (FR-19).
     */
    List<MessageDto> getMessages(Long conversationId, Long currentUserId);

    /**
     * Sends a text message (1 - 1,000 characters) into an existing conversation.
     * 404 unknown conversation; 403 not a participant (FR-19); 409 post no longer Active (FR-12).
     */
    MessageDto sendMessage(Long conversationId, Long currentUserId, SendMessageRequest request);
}
