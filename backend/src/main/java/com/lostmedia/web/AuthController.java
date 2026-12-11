package com.lostmedia.web;

import com.lostmedia.domain.User;
import com.lostmedia.dto.auth.LoginRequest;
import com.lostmedia.dto.auth.RegisterRequest;
import com.lostmedia.dto.common.ApiMessage;
import com.lostmedia.dto.user.CurrentUserResponse;
import com.lostmedia.exception.BadRequestException;
import com.lostmedia.mapper.UserMapper;
import com.lostmedia.security.AppUserPrincipal;
import com.lostmedia.security.CookieService;
import com.lostmedia.security.JwtService;
import com.lostmedia.service.AuthService;
import com.lostmedia.service.UserService;
import io.jsonwebtoken.Claims;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Autenticación", description = "Registro, inicio de sesión y gestión de la sesión")
@RestController
@RequestMapping("/auth")
public class AuthController {

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);

    private final AuthService authService;
    private final UserService userService;
    private final UserMapper userMapper;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final CookieService cookieService;

    public AuthController(AuthService authService,
                          UserService userService,
                          UserMapper userMapper,
                          AuthenticationManager authenticationManager,
                          JwtService jwtService,
                          CookieService cookieService) {
        this.authService = authService;
        this.userService = userService;
        this.userMapper = userMapper;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.cookieService = cookieService;
    }

    @Operation(summary = "Registrar una nueva cuenta e iniciar sesión")
    @PostMapping("/register")
    public ResponseEntity<CurrentUserResponse> register(@Valid @RequestBody RegisterRequest request) {
        User user = authService.register(request);
        return issueSession(user, HttpStatus.CREATED);
    }

    @Operation(summary = "Iniciar sesión con correo y contraseña")
    @PostMapping("/login")
    public ResponseEntity<CurrentUserResponse> login(@Valid @RequestBody LoginRequest request) {
        log.info("Intento de inicio de sesión: {}", request.email());
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.email(), request.password()));
        AppUserPrincipal principal = (AppUserPrincipal) authentication.getPrincipal();
        User user = userService.getEntity(principal.getId());
        log.info("Inicio de sesión correcto: id={}, email={}", user.getId(), user.getEmail());
        return issueSession(user, HttpStatus.OK);
    }

    @Operation(summary = "Renovar el token de acceso usando la cookie de refresco")
    @PostMapping("/refresh")
    public ResponseEntity<CurrentUserResponse> refresh(HttpServletRequest request) {
        String refreshToken = cookieService.readCookie(request, CookieService.REFRESH_COOKIE);
        if (refreshToken == null) {
            throw new BadRequestException("No hay sesión que renovar");
        }
        Claims claims = jwtService.parse(refreshToken, JwtService.TYPE_REFRESH);
        if (claims == null) {
            throw new BadRequestException("La sesión ha caducado, inicia sesión de nuevo");
        }
        User user = userService.getEntity(jwtService.extractUserId(claims));
        return issueSession(user, HttpStatus.OK);
    }

    @Operation(summary = "Cerrar sesión (elimina las cookies)")
    @PostMapping("/logout")
    public ResponseEntity<ApiMessage> logout() {
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookieService.clearAccessCookie().toString())
                .header(HttpHeaders.SET_COOKIE, cookieService.clearRefreshCookie().toString())
                .body(new ApiMessage("Sesión cerrada correctamente"));
    }

    @Operation(summary = "Obtener el usuario autenticado")
    @GetMapping("/me")
    public CurrentUserResponse me(@AuthenticationPrincipal AppUserPrincipal principal) {
        return userService.getCurrentUser(principal.getId());
    }

    private ResponseEntity<CurrentUserResponse> issueSession(User user, HttpStatus status) {
        String accessToken = jwtService.generateAccessToken(user.getId(), user.getEmail());
        String refreshToken = jwtService.generateRefreshToken(user.getId(), user.getEmail());
        ResponseCookie accessCookie =
                cookieService.buildAccessCookie(accessToken, jwtService.getAccessTtlSeconds());
        ResponseCookie refreshCookie =
                cookieService.buildRefreshCookie(refreshToken, jwtService.getRefreshTtlSeconds());
        return ResponseEntity.status(status)
                .header(HttpHeaders.SET_COOKIE, accessCookie.toString())
                .header(HttpHeaders.SET_COOKIE, refreshCookie.toString())
                .body(userMapper.toCurrentUser(user));
    }
}
