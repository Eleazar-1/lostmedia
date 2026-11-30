package com.lostmedia.dto.message;

import java.time.Instant;

/**
 * Resumen de una conversación para el listado de mensajes.
 */
public record ConversationSummaryResponse(
        Long id,
        Long itemId,
        String itemTitle,
        String itemImageUrl,
        Long otherUserId,
        String otherUserDisplayName,
        String otherUsername,
        String lastMessage,
        Instant lastMessageAt,
        long unreadCount
) {
}
