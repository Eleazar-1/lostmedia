package com.lostmedia.service;

import com.lostmedia.domain.User;
import com.lostmedia.dto.auth.RegisterRequest;
import com.lostmedia.exception.ConflictException;
import com.lostmedia.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public User register(RegisterRequest request) {
        log.info("Intento de registro: username='{}', email='{}'", request.username(), request.email());

        if (userRepository.existsByEmailIgnoreCase(request.email())) {
            throw new ConflictException("Ya existe una cuenta con ese correo electrónico");
        }
        if (userRepository.existsByUsernameIgnoreCase(request.username())) {
            throw new ConflictException("Ese nombre de usuario ya está en uso");
        }

        User user = new User();
        user.setUsername(request.username().trim());
        user.setDisplayName(request.displayName().trim());
        user.setEmail(request.email().trim().toLowerCase());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        User saved = userRepository.save(user);

        log.info("Cuenta creada: id={}, username='{}', email='{}'",
                saved.getId(), saved.getUsername(), saved.getEmail());
        return saved;
    }
}
