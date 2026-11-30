package com.lostmedia.service;

import com.lostmedia.domain.Notification;
import com.lostmedia.dto.notification.NotificationResponse;
import com.lostmedia.exception.ResourceNotFoundException;
import com.lostmedia.mapper.ItemMapper;
import com.lostmedia.repository.NotificationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final ItemMapper itemMapper;

    public NotificationService(NotificationRepository notificationRepository, ItemMapper itemMapper) {
        this.notificationRepository = notificationRepository;
        this.itemMapper = itemMapper;
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> list(Long userId) {
        return notificationRepository.findTop30ByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public long unreadCount(Long userId) {
        return notificationRepository.countByUserIdAndReadAtIsNull(userId);
    }

    @Transactional
    public void markRead(Long userId, Long notificationId) {
        Notification n = notificationRepository.findByIdAndUserId(notificationId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Aviso no encontrado"));
        if (!n.isRead()) {
            n.setReadAt(Instant.now());
        }
    }

    @Transactional
    public void markAllRead(Long userId) {
        notificationRepository.markAllRead(userId, Instant.now());
    }

    private NotificationResponse toResponse(Notification n) {
        return new NotificationResponse(
                n.getId(),
                n.getType().name(),
                n.isRead(),
                n.getCreatedAt(),
                itemMapper.toSummary(n.getItem()),
                n.getRelatedItem() != null ? n.getRelatedItem().getId() : null,
                n.getRelatedItem() != null ? n.getRelatedItem().getTitle() : null);
    }
}
