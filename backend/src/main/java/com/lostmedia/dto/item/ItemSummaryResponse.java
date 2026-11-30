package com.lostmedia.dto.item;

import java.time.Instant;
import java.time.LocalDate;

/**
 * Representación resumida de una publicación (tarjetas del marketplace).
 */
public record ItemSummaryResponse(
        Long id,
        String title,
        String category,
        String categoryLabel,
        String status,
        String statusLabel,
        String city,
        String province,
        String locationText,
        LocalDate foundDate,
        Instant createdAt,
        String primaryImageUrl,
        String ownerUsername,
        String ownerDisplayName
) {
}
