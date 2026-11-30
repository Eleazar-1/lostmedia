package com.lostmedia.dto.notification;

import com.lostmedia.dto.item.ItemSummaryResponse;

import java.time.Instant;

/**
 * Aviso para el usuario.
 *
 * @param item             publicación nueva que ha provocado el aviso
 * @param relatedItemId    publicación del usuario con la que coincide
 * @param relatedItemTitle título de esa publicación
 */
public record NotificationResponse(
        Long id,
        String type,
        boolean read,
        Instant createdAt,
        ItemSummaryResponse item,
        Long relatedItemId,
        String relatedItemTitle
) {
}
