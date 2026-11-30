package com.lostmedia.dto.auth;

import com.lostmedia.validation.PasswordMatches;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

@PasswordMatches(message = "Las contraseñas no coinciden")
public record RegisterRequest(

        @NotBlank(message = "El nombre de usuario es obligatorio")
        @Size(min = 3, max = 30, message = "El nombre de usuario debe tener entre 3 y 30 caracteres")
        @Pattern(regexp = "^[a-zA-Z0-9_.-]+$",
                message = "El nombre de usuario solo puede contener letras, números y . _ -")
        String username,

        @NotBlank(message = "El nombre visible es obligatorio")
        @Size(min = 2, max = 80, message = "El nombre visible debe tener entre 2 y 80 caracteres")
        String displayName,

        @NotBlank(message = "El correo electrónico es obligatorio")
        @Email(message = "El correo electrónico no es válido")
        @Size(max = 160)
        String email,

        @NotBlank(message = "La contraseña es obligatoria")
        @Size(min = 8, max = 72, message = "La contraseña debe tener entre 8 y 72 caracteres")
        @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).+$",
                message = "La contraseña debe incluir al menos una letra y un número")
        String password,

        @NotBlank(message = "Debes confirmar la contraseña")
        String confirmPassword

) implements PasswordConfirmable {
}
