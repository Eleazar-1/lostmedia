package com.lostmedia.dto.item;

import com.lostmedia.dto.user.PublicUserResponse;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/**
 * Representación completa de una publicación.
 */
public record ItemDetailResponse(
        Long id,
        String title,
        String description,
        String type,
        String typeLabel,
        String category,
        String categoryLabel,
        String status,
        String statusLabel,
        String locationText,
        String city,
        String province,
        LocalDate foundDate,
        Double latitude,
        Double longitude,
        Instant createdAt,
        Instant updatedAt,
        List<ItemImageResponse> images,
        PublicUserResponse owner
) {
}
