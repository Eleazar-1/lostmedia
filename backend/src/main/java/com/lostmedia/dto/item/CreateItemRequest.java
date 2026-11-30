package com.lostmedia.dto.item;

import com.lostmedia.domain.ItemCategory;
import com.lostmedia.domain.ItemType;
import jakarta.validation.constraints.*;

import java.time.LocalDate;

public record CreateItemRequest(

        /** FOUND (lo he encontrado) o LOST (lo he perdido). Si no se indica, FOUND. */
        ItemType type,

        @NotBlank(message = "El título es obligatorio")
        @Size(min = 3, max = 120, message = "El título debe tener entre 3 y 120 caracteres")
        String title,

        @NotBlank(message = "La descripción es obligatoria")
        @Size(min = 10, max = 4000, message = "La descripción debe tener entre 10 y 4000 caracteres")
        String description,

        @NotNull(message = "La categoría es obligatoria")
        ItemCategory category,

        @NotBlank(message = "La ubicación aproximada es obligatoria")
        @Size(max = 200)
        String locationText,

        @NotBlank(message = "La ciudad es obligatoria")
        @Size(max = 100)
        String city,

        @NotBlank(message = "La provincia es obligatoria")
        @Size(max = 100)
        String province,

        /** Fecha en la que se encontró (FOUND) o se perdió (LOST) el objeto. */
        @NotNull(message = "La fecha es obligatoria")
        @PastOrPresent(message = "La fecha no puede ser futura")
        LocalDate foundDate,

        @DecimalMin(value = "-90.0", message = "Latitud no válida")
        @DecimalMax(value = "90.0", message = "Latitud no válida")
        Double latitude,

        @DecimalMin(value = "-180.0", message = "Longitud no válida")
        @DecimalMax(value = "180.0", message = "Longitud no válida")
        Double longitude
) {
}
