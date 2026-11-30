package com.lostmedia.web;

import com.lostmedia.dto.notification.NotificationResponse;
import com.lostmedia.security.AppUserPrincipal;
import com.lostmedia.service.NotificationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@Tag(name = "Avisos", description = "Avisos del usuario (p. ej. posibles coincidencias)")
@RestController
@RequestMapping("/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @Operation(summary = "Últimos avisos del usuario")
    @GetMapping
    public List<NotificationResponse> list(@AuthenticationPrincipal AppUserPrincipal principal) {
        return notificationService.list(principal.getId());
    }

    @Operation(summary = "Número de avisos sin leer")
    @GetMapping("/unread-count")
    public Map<String, Long> unreadCount(@AuthenticationPrincipal AppUserPrincipal principal) {
        return Map.of("unread", notificationService.unreadCount(principal.getId()));
    }

    @Operation(summary = "Marcar un aviso como leído")
    @PostMapping("/{id}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markRead(@AuthenticationPrincipal AppUserPrincipal principal, @PathVariable Long id) {
        notificationService.markRead(principal.getId(), id);
    }

    @Operation(summary = "Marcar todos los avisos como leídos")
    @PostMapping("/read-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markAllRead(@AuthenticationPrincipal AppUserPrincipal principal) {
        notificationService.markAllRead(principal.getId());
    }
}
