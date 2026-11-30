package com.lostmedia.web;

import com.lostmedia.domain.ItemStatus;
import com.lostmedia.dto.common.ApiMessage;
import com.lostmedia.dto.common.PageResponse;
import com.lostmedia.dto.item.ItemSummaryResponse;
import com.lostmedia.dto.user.ChangePasswordRequest;
import com.lostmedia.dto.user.CurrentUserResponse;
import com.lostmedia.dto.user.PublicUserResponse;
import com.lostmedia.dto.user.UpdateProfileRequest;
import com.lostmedia.security.AppUserPrincipal;
import com.lostmedia.service.FoundItemService;
import com.lostmedia.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@Tag(name = "Usuarios", description = "Perfil del usuario, configuración y perfiles públicos")
@RestController
@RequestMapping("/users")
public class UserController {

    private final UserService userService;
    private final FoundItemService itemService;

    public UserController(UserService userService, FoundItemService itemService) {
        this.userService = userService;
        this.itemService = itemService;
    }

    @Operation(summary = "Perfil del usuario autenticado")
    @GetMapping("/me")
    public CurrentUserResponse me(@AuthenticationPrincipal AppUserPrincipal principal) {
        return userService.getCurrentUser(principal.getId());
    }

    @Operation(summary = "Editar el perfil")
    @PutMapping("/me")
    public CurrentUserResponse updateProfile(
            @AuthenticationPrincipal AppUserPrincipal principal,
            @Valid @RequestBody UpdateProfileRequest request) {
        return userService.updateProfile(principal.getId(), request);
    }

    @Operation(summary = "Cambiar la contraseña")
    @PostMapping("/me/password")
    public ApiMessage changePassword(
            @AuthenticationPrincipal AppUserPrincipal principal,
            @Valid @RequestBody ChangePasswordRequest request) {
        userService.changePassword(principal.getId(), request);
        return new ApiMessage("Contraseña actualizada correctamente");
    }

    @Operation(summary = "Actualizar la foto de perfil")
    @PostMapping(value = "/me/avatar", consumes = "multipart/form-data")
    public CurrentUserResponse updateAvatar(
            @AuthenticationPrincipal AppUserPrincipal principal,
            @RequestPart("avatar") MultipartFile avatar) {
        return userService.updateAvatar(principal.getId(), avatar);
    }

    @Operation(summary = "Publicaciones del usuario autenticado (filtrable por estado)")
    @GetMapping("/me/items")
    public PageResponse<ItemSummaryResponse> myItems(
            @AuthenticationPrincipal AppUserPrincipal principal,
            @RequestParam(required = false) ItemStatus status,
            @PageableDefault(size = 12, sort = "createdAt", direction = Sort.Direction.DESC)
            Pageable pageable) {
        return itemService.listByOwner(principal.getId(), status, pageable);
    }

    @Operation(summary = "Eliminar la cuenta propia")
    @DeleteMapping("/me")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAccount(
            @AuthenticationPrincipal AppUserPrincipal principal,
            @RequestParam String password) {
        userService.deleteAccount(principal.getId(), password);
    }

    @Operation(summary = "Perfil público de un usuario")
    @GetMapping("/{id}/public")
    public PublicUserResponse publicProfile(@PathVariable Long id) {
        return userService.getPublicProfile(id);
    }

    @Operation(summary = "Publicaciones públicas de un usuario")
    @GetMapping("/{id}/items")
    public PageResponse<ItemSummaryResponse> userItems(
            @PathVariable Long id,
            @PageableDefault(size = 12, sort = "createdAt", direction = Sort.Direction.DESC)
            Pageable pageable) {
        return itemService.listByOwner(id, null, pageable);
    }
}
