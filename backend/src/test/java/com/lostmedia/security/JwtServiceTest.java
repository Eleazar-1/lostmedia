package com.lostmedia.security;

import com.lostmedia.config.SecurityProperties;
import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class JwtServiceTest {

    private JwtService jwtService;

    @BeforeEach
    void setUp() {
        SecurityProperties props = new SecurityProperties();
        props.getJwt().setSecret("una-clave-de-prueba-suficientemente-larga-1234567890");
        props.getJwt().setAccessTokenTtlSeconds(3600);
        props.getJwt().setRefreshTokenTtlSeconds(7200);
        jwtService = new JwtService(props);
    }

    @Test
    void accessToken_roundTrip_returnsUserId() {
        String token = jwtService.generateAccessToken(42L, "user@example.com");
        Claims claims = jwtService.parse(token, JwtService.TYPE_ACCESS);

        assertThat(claims).isNotNull();
        assertThat(jwtService.extractUserId(claims)).isEqualTo(42L);
        assertThat(claims.get("email", String.class)).isEqualTo("user@example.com");
    }

    @Test
    void accessToken_parsedAsRefresh_returnsNull() {
        String token = jwtService.generateAccessToken(1L, "user@example.com");
        assertThat(jwtService.parse(token, JwtService.TYPE_REFRESH)).isNull();
    }

    @Test
    void invalidToken_returnsNull() {
        assertThat(jwtService.parse("esto-no-es-un-jwt", JwtService.TYPE_ACCESS)).isNull();
    }
}
