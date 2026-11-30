package com.lostmedia.exception;

/**
 * Se lanza ante un conflicto (p. ej. email o usuario ya existentes). HTTP 409.
 */
public class ConflictException extends RuntimeException {
    public ConflictException(String message) {
        super(message);
    }
}
