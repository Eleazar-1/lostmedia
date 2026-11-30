package com.lostmedia.dto.user;

import java.time.Instant;

/**
 * Datos públicos de un usuario (sin información sensible).
 */
public record PublicUserResponse(
        Long id,
        String username,
        String displayName,
        String bio,
        String avatarUrl,
        Instant createdAt,
        long publishedCount,
        long recoveredCount
) {
}
