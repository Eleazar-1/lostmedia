package com.lostmedia.dto.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(

        @NotBlank(message = "El nombre visible es obligatorio")
        @Size(min = 2, max = 80, message = "El nombre visible debe tener entre 2 y 80 caracteres")
        String displayName,

        @NotBlank(message = "El nombre de usuario es obligatorio")
        @Size(min = 3, max = 30, message = "El nombre de usuario debe tener entre 3 y 30 caracteres")
        @Pattern(regexp = "^[a-zA-Z0-9_.-]+$",
                message = "El nombre de usuario solo puede contener letras, números y . _ -")
        String username,

        @Size(max = 500, message = "La biografía no puede superar los 500 caracteres")
        String bio
) {
}
