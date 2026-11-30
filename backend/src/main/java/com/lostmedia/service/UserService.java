package com.lostmedia.service;

import com.lostmedia.domain.ItemStatus;
import com.lostmedia.domain.User;
import com.lostmedia.dto.user.ChangePasswordRequest;
import com.lostmedia.dto.user.CurrentUserResponse;
import com.lostmedia.dto.user.PublicUserResponse;
import com.lostmedia.dto.user.UpdateProfileRequest;
import com.lostmedia.exception.BadRequestException;
import com.lostmedia.exception.ConflictException;
import com.lostmedia.exception.ResourceNotFoundException;
import com.lostmedia.mapper.UserMapper;
import com.lostmedia.repository.FoundItemRepository;
import com.lostmedia.repository.UserRepository;
import com.lostmedia.storage.StorageService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final FoundItemRepository itemRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final StorageService storageService;

    public UserService(UserRepository userRepository,
                       FoundItemRepository itemRepository,
                       UserMapper userMapper,
                       PasswordEncoder passwordEncoder,
                       StorageService storageService) {
        this.userRepository = userRepository;
        this.itemRepository = itemRepository;
        this.userMapper = userMapper;
        this.passwordEncoder = passwordEncoder;
        this.storageService = storageService;
    }

    @Transactional(readOnly = true)
    public User getEntity(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));
    }

    @Transactional(readOnly = true)
    public CurrentUserResponse getCurrentUser(Long userId) {
        return userMapper.toCurrentUser(getEntity(userId));
    }

    @Transactional(readOnly = true)
    public PublicUserResponse getPublicProfile(Long userId) {
        User user = getEntity(userId);
        return buildPublicProfile(user);
    }

    @Transactional(readOnly = true)
    public PublicUserResponse buildPublicProfile(User user) {
        long published = itemRepository.countByOwner(user);
        long recovered = itemRepository.countByOwnerAndStatus(user, ItemStatus.RECOVERED);
        return userMapper.toPublicUser(user, published, recovered);
    }

    @Transactional
    public CurrentUserResponse updateProfile(Long userId, UpdateProfileRequest request) {
        User user = getEntity(userId);

        String newUsername = request.username().trim();
        if (!newUsername.equalsIgnoreCase(user.getUsername())
                && userRepository.existsByUsernameIgnoreCase(newUsername)) {
            throw new ConflictException("Ese nombre de usuario ya está en uso");
        }

        user.setUsername(newUsername);
        user.setDisplayName(request.displayName().trim());
        user.setBio(request.bio() == null ? null : request.bio().trim());
        return userMapper.toCurrentUser(user);
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        User user = getEntity(userId);
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("La contraseña actual no es correcta");
        }
        if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw new BadRequestException("La nueva contraseña debe ser diferente a la actual");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
    }

    @Transactional
    public CurrentUserResponse updateAvatar(Long userId, MultipartFile file) {
        User user = getEntity(userId);
        String oldAvatar = user.getAvatarFilename();
        String filename = storageService.store(file);
        user.setAvatarFilename(filename);
        if (oldAvatar != null) {
            storageService.delete(oldAvatar);
        }
        return userMapper.toCurrentUser(user);
    }

    @Transactional
    public void deleteAccount(Long userId, String currentPassword) {
        User user = getEntity(userId);
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new BadRequestException("La contraseña no es correcta");
        }
        // Las publicaciones, imágenes, conversaciones y mensajes se eliminan en cascada (ON DELETE CASCADE).
        userRepository.delete(user);
    }
}
