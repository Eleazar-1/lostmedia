package com.lostmedia.service;

import com.lostmedia.domain.*;
import com.lostmedia.dto.message.ConversationDetailResponse;
import com.lostmedia.dto.message.ConversationSummaryResponse;
import com.lostmedia.dto.message.MessageResponse;
import com.lostmedia.exception.BadRequestException;
import com.lostmedia.exception.ForbiddenException;
import com.lostmedia.exception.ResourceNotFoundException;
import com.lostmedia.repository.ConversationRepository;
import com.lostmedia.repository.FoundItemRepository;
import com.lostmedia.repository.MessageRepository;
import com.lostmedia.storage.FileUrlResolver;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class ConversationService {

    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final FoundItemRepository itemRepository;
    private final UserService userService;
    private final FileUrlResolver urlResolver;

    public ConversationService(ConversationRepository conversationRepository,
                               MessageRepository messageRepository,
                               FoundItemRepository itemRepository,
                               UserService userService,
                               FileUrlResolver urlResolver) {
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.itemRepository = itemRepository;
        this.userService = userService;
        this.urlResolver = urlResolver;
    }

    @Transactional
    public ConversationDetailResponse startConversation(Long starterId, Long itemId, String message) {
        FoundItem item = itemRepository.findWithOwnerAndImagesById(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Publicación no encontrada"));

        User owner = item.getOwner();
        if (owner.getId().equals(starterId)) {
            throw new BadRequestException("No puedes contactar contigo mismo sobre tu propia publicación");
        }
        User starter = userService.getEntity(starterId);

        Conversation conversation = conversationRepository.findByItemAndStarter(item, starter)
                .orElseGet(() -> {
                    Conversation c = new Conversation();
                    c.setItem(item);
                    c.setStarter(starter);
                    c.setOwner(owner);
                    return conversationRepository.save(c);
                });

        addMessage(conversation, starter, message);
        return toDetail(conversation, starterId);
    }

    @Transactional(readOnly = true)
    public List<ConversationSummaryResponse> listForUser(Long userId) {
        User user = userService.getEntity(userId);
        return conversationRepository.findAllForUser(user).stream()
                .map(c -> toSummary(c, user))
                .toList();
    }

    @Transactional
    public ConversationDetailResponse getDetail(Long userId, Long conversationId) {
        Conversation conversation = loadParticipantConversation(userId, conversationId);
        messageRepository.markConversationRead(conversation, requireUser(userId, conversation), Instant.now());
        return toDetail(conversation, userId);
    }

    @Transactional
    public MessageResponse sendMessage(Long userId, Long conversationId, String content) {
        Conversation conversation = loadParticipantConversation(userId, conversationId);
        User sender = requireUser(userId, conversation);
        Message message = addMessage(conversation, sender, content);
        return toMessage(message, userId);
    }

    @Transactional(readOnly = true)
    public long unreadTotal(Long userId) {
        User user = userService.getEntity(userId);
        return messageRepository.countAllUnreadForUser(user);
    }

    // ---------------------------------------------------------------- Helpers

    private Message addMessage(Conversation conversation, User sender, String content) {
        Message message = new Message();
        message.setConversation(conversation);
        message.setSender(sender);
        message.setContent(content.trim());
        Message saved = messageRepository.save(message);
        conversation.touch();
        return saved;
    }

    private Conversation loadParticipantConversation(Long userId, Long conversationId) {
        Conversation conversation = conversationRepository.findWithParticipantsById(conversationId)
                .orElseThrow(() -> new ResourceNotFoundException("Conversación no encontrada"));
        if (!conversation.isParticipant(userId)) {
            throw new ForbiddenException("No tienes acceso a esta conversación");
        }
        return conversation;
    }

    private User requireUser(Long userId, Conversation conversation) {
        return conversation.getStarter().getId().equals(userId)
                ? conversation.getStarter()
                : conversation.getOwner();
    }

    private ConversationSummaryResponse toSummary(Conversation c, User me) {
        Message last = messageRepository.findTopByConversationOrderByCreatedAtDesc(c);
        long unread = messageRepository.countUnread(c, me);
        User other = c.otherParticipant(me.getId());
        return new ConversationSummaryResponse(
                c.getId(),
                c.getItem().getId(),
                c.getItem().getTitle(),
                primaryImageUrl(c.getItem()),
                other.getId(),
                other.getDisplayName(),
                other.getUsername(),
                last == null ? null : last.getContent(),
                last == null ? c.getUpdatedAt() : last.getCreatedAt(),
                unread);
    }

    private ConversationDetailResponse toDetail(Conversation c, Long userId) {
        List<MessageResponse> messages = messageRepository
                .findByConversationOrderByCreatedAtAsc(c).stream()
                .map(m -> toMessage(m, userId))
                .toList();
        User other = c.otherParticipant(userId);
        return new ConversationDetailResponse(
                c.getId(),
                c.getItem().getId(),
                c.getItem().getTitle(),
                primaryImageUrl(c.getItem()),
                c.getItem().getStatus().name(),
                other.getId(),
                other.getDisplayName(),
                other.getUsername(),
                messages);
    }

    private MessageResponse toMessage(Message m, Long userId) {
        return new MessageResponse(
                m.getId(),
                m.getConversation().getId(),
                m.getSender().getId(),
                m.getSender().getDisplayName(),
                m.getSender().getId().equals(userId),
                m.getContent(),
                m.getCreatedAt(),
                m.getReadAt());
    }

    private String primaryImageUrl(FoundItem item) {
        return item.getImages().stream()
                .filter(ItemImage::isPrimary)
                .map(ItemImage::getFilename)
                .findFirst()
                .or(() -> item.getImages().stream().map(ItemImage::getFilename).findFirst())
                .map(urlResolver::url)
                .orElse(null);
    }
}
