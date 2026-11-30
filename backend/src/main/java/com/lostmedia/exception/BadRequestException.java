package com.lostmedia.exception;

/**
 * Se lanza ante una solicitud inválida. Se traduce a HTTP 400.
 */
public class BadRequestException extends RuntimeException {
    public BadRequestException(String message) {
        super(message);
    }
}
