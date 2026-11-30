package com.lostmedia.dto.item;

import com.lostmedia.domain.ItemCategory;
import com.lostmedia.domain.ItemStatus;
import com.lostmedia.domain.ItemType;

import java.time.LocalDate;

/**
 * Filtros combinables de la búsqueda de publicaciones. Todos son opcionales.
 *
 * @param latitude  junto con longitude y radiusKm, busca alrededor de un punto
 * @param radiusKm  radio de búsqueda en kilómetros
 * @param fromDate  solo objetos encontrados/perdidos a partir de esta fecha
 */
public record ItemSearchFilter(
        String keyword,
        ItemType type,
        ItemCategory category,
        String city,
        String province,
        ItemStatus status,
        Double latitude,
        Double longitude,
        Double radiusKm,
        LocalDate fromDate
) {

    public boolean hasLocation() {
        return latitude != null && longitude != null && radiusKm != null && radiusKm > 0;
    }
}
