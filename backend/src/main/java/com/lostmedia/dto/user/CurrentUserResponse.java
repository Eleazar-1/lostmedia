package com.lostmedia.dto.user;

import java.time.Instant;

/**
 * Datos del usuario autenticado (incluye el correo, que es privado).
 */
public record CurrentUserResponse(
        Long id,
        String username,
        String displayName,
        String email,
        String bio,
        String avatarUrl,
        Instant createdAt
) {
}
