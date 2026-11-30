package com.lostmedia.service;

import com.lostmedia.domain.User;
import com.lostmedia.dto.auth.RegisterRequest;
import com.lostmedia.exception.ConflictException;
import com.lostmedia.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    UserRepository userRepository;

    @Mock
    PasswordEncoder passwordEncoder;

    @InjectMocks
    AuthService authService;

    private RegisterRequest request() {
        return new RegisterRequest("marcos", "Marcos G.", "marcos@example.com",
                "Secreta123", "Secreta123");
    }

    @Test
    void register_hashesPassword_andSavesUser() {
        when(userRepository.existsByEmailIgnoreCase(anyString())).thenReturn(false);
        when(userRepository.existsByUsernameIgnoreCase(anyString())).thenReturn(false);
        when(passwordEncoder.encode("Secreta123")).thenReturn("hash-bcrypt");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        User saved = authService.register(request());

        assertThat(saved.getEmail()).isEqualTo("marcos@example.com");
        assertThat(saved.getPasswordHash()).isEqualTo("hash-bcrypt");
        assertThat(saved.getPasswordHash()).isNotEqualTo("Secreta123");
        verify(userRepository).save(any(User.class));
    }

    @Test
    void register_withExistingEmail_throwsConflict() {
        when(userRepository.existsByEmailIgnoreCase("marcos@example.com")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(request()))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("correo");

        verify(userRepository, never()).save(any());
    }

    @Test
    void register_withExistingUsername_throwsConflict() {
        when(userRepository.existsByEmailIgnoreCase(anyString())).thenReturn(false);
        when(userRepository.existsByUsernameIgnoreCase("marcos")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(request()))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("usuario");

        verify(userRepository, never()).save(any());
    }
}
