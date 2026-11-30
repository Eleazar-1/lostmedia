package com.lostmedia.dto.message;

import java.time.Instant;

public record MessageResponse(
        Long id,
        Long conversationId,
        Long senderId,
        String senderDisplayName,
        boolean mine,
        String content,
        Instant createdAt,
        Instant readAt
) {
}
