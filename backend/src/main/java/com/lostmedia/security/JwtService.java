package com.lostmedia.security;

import com.lostmedia.config.SecurityProperties;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;

/**
 * Genera y valida los tokens JWT de acceso y de refresco.
 */
@Service
public class JwtService {

    public static final String TYPE_ACCESS = "access";
    public static final String TYPE_REFRESH = "refresh";

    private final SecretKey key;
    private final long accessTtl;
    private final long refreshTtl;

    public JwtService(SecurityProperties properties) {
        byte[] secretBytes = properties.getJwt().getSecret().getBytes(StandardCharsets.UTF_8);
        if (secretBytes.length < 32) {
            throw new IllegalStateException(
                    "El secreto JWT (app.security.jwt.secret) debe tener al menos 32 bytes.");
        }
        this.key = Keys.hmacShaKeyFor(secretBytes);
        this.accessTtl = properties.getJwt().getAccessTokenTtlSeconds();
        this.refreshTtl = properties.getJwt().getRefreshTokenTtlSeconds();
    }

    public String generateAccessToken(Long userId, String email) {
        return buildToken(userId, email, TYPE_ACCESS, accessTtl);
    }

    public String generateRefreshToken(Long userId, String email) {
        return buildToken(userId, email, TYPE_REFRESH, refreshTtl);
    }

    public long getAccessTtlSeconds() {
        return accessTtl;
    }

    public long getRefreshTtlSeconds() {
        return refreshTtl;
    }

    private String buildToken(Long userId, String email, String type, long ttlSeconds) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(String.valueOf(userId))
                .claim("email", email)
                .claim("type", type)
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusSeconds(ttlSeconds)))
                .signWith(key)
                .compact();
    }

    /**
     * Devuelve los claims si el token es válido y del tipo esperado, o null si no lo es.
     */
    public Claims parse(String token, String expectedType) {
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(key)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
            if (!expectedType.equals(claims.get("type", String.class))) {
                return null;
            }
            return claims;
        } catch (JwtException | IllegalArgumentException ex) {
            return null;
        }
    }

    public Long extractUserId(Claims claims) {
        return Long.valueOf(claims.getSubject());
    }
}
