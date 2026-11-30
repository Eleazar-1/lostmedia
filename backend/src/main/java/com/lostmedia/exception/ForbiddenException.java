package com.lostmedia.exception;

/**
 * Se lanza cuando el usuario autenticado no tiene permiso. Se traduce a HTTP 403.
 */
public class ForbiddenException extends RuntimeException {
    public ForbiddenException(String message) {
        super(message);
    }
}
