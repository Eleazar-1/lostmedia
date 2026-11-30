package com.lostmedia.dto.item;

public record ItemImageResponse(
        Long id,
        String url,
        boolean primary,
        int sortOrder
) {
}
