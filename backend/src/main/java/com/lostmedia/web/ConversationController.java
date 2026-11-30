package com.lostmedia.web;

import com.lostmedia.dto.message.*;
import com.lostmedia.security.AppUserPrincipal;
import com.lostmedia.service.ConversationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@Tag(name = "Mensajería", description = "Conversaciones y mensajes entre usuarios")
@RestController
@RequestMapping("/conversations")
public class ConversationController {

    private final ConversationService conversationService;

    public ConversationController(ConversationService conversationService) {
        this.conversationService = conversationService;
    }

    @Operation(summary = "Iniciar (o continuar) una conversación sobre una publicación")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ConversationDetailResponse start(
            @AuthenticationPrincipal AppUserPrincipal principal,
            @Valid @RequestBody StartConversationRequest request) {
        return conversationService.startConversation(
                principal.getId(), request.itemId(), request.message());
    }

    @Operation(summary = "Listar mis conversaciones")
    @GetMapping
    public List<ConversationSummaryResponse> list(
            @AuthenticationPrincipal AppUserPrincipal principal) {
        return conversationService.listForUser(principal.getId());
    }

    @Operation(summary = "Número total de mensajes sin leer")
    @GetMapping("/unread-count")
    public Map<String, Long> unreadCount(
            @AuthenticationPrincipal AppUserPrincipal principal) {
        return Map.of("unread", conversationService.unreadTotal(principal.getId()));
    }

    @Operation(summary = "Ver una conversación y marcar sus mensajes como leídos")
    @GetMapping("/{id}")
    public ConversationDetailResponse detail(
            @AuthenticationPrincipal AppUserPrincipal principal,
            @PathVariable Long id) {
        return conversationService.getDetail(principal.getId(), id);
    }

    @Operation(summary = "Enviar un mensaje en una conversación")
    @PostMapping("/{id}/messages")
    @ResponseStatus(HttpStatus.CREATED)
    public MessageResponse send(
            @AuthenticationPrincipal AppUserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody SendMessageRequest request) {
        return conversationService.sendMessage(principal.getId(), id, request.content());
    }
}
