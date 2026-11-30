package com.lostmedia.dto.auth;

/**
 * Permite reutilizar la validación de coincidencia de contraseñas.
 */
public interface PasswordConfirmable {
    String password();

    String confirmPassword();
}
