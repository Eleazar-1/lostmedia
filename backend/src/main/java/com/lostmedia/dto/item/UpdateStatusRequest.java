package com.lostmedia.dto.item;

import com.lostmedia.domain.ItemStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateStatusRequest(
        @NotNull(message = "El estado es obligatorio")
        ItemStatus status
) {
}
