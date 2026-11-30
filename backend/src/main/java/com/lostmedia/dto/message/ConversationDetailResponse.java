package com.lostmedia.dto.message;

import java.util.List;

/**
 * Detalle completo de una conversación con sus mensajes.
 */
public record ConversationDetailResponse(
        Long id,
        Long itemId,
        String itemTitle,
        String itemImageUrl,
        String itemStatus,
        Long otherUserId,
        String otherUserDisplayName,
        String otherUsername,
        List<MessageResponse> messages
) {
}
