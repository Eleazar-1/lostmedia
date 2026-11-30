package com.lostmedia.security;

import com.lostmedia.config.SecurityProperties;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

/**
 * Construye las cookies HttpOnly que transportan los tokens JWT.
 */
@Service
public class CookieService {

    public static final String ACCESS_COOKIE = "access_token";
    public static final String REFRESH_COOKIE = "refresh_token";

    private static final String ACCESS_PATH = "/api";
    private static final String REFRESH_PATH = "/api/auth";

    private final SecurityProperties properties;

    public CookieService(SecurityProperties properties) {
        this.properties = properties;
    }

    public ResponseCookie buildAccessCookie(String token, long maxAgeSeconds) {
        return base(ACCESS_COOKIE, token, ACCESS_PATH, maxAgeSeconds).build();
    }

    public ResponseCookie buildRefreshCookie(String token, long maxAgeSeconds) {
        return base(REFRESH_COOKIE, token, REFRESH_PATH, maxAgeSeconds).build();
    }

    public ResponseCookie clearAccessCookie() {
        return base(ACCESS_COOKIE, "", ACCESS_PATH, 0).build();
    }

    public ResponseCookie clearRefreshCookie() {
        return base(REFRESH_COOKIE, "", REFRESH_PATH, 0).build();
    }

    private ResponseCookie.ResponseCookieBuilder base(String name, String value,
                                                      String path, long maxAge) {
        return ResponseCookie.from(name, value)
                .httpOnly(true)
                .secure(properties.getCookie().isSecure())
                .sameSite(properties.getCookie().getSameSite())
                .path(path)
                .maxAge(maxAge);
    }

    public String readCookie(HttpServletRequest request, String name) {
        if (request.getCookies() == null) {
            return null;
        }
        for (jakarta.servlet.http.Cookie cookie : request.getCookies()) {
            if (name.equals(cookie.getName()) && StringUtils.hasText(cookie.getValue())) {
                return cookie.getValue();
            }
        }
        return null;
    }
}
