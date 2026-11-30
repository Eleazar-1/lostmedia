package com.lostmedia.web;

import com.lostmedia.domain.ItemCategory;
import com.lostmedia.domain.ItemStatus;
import com.lostmedia.domain.ItemType;
import com.lostmedia.dto.common.PageResponse;
import com.lostmedia.dto.item.*;
import com.lostmedia.security.AppUserPrincipal;
import com.lostmedia.service.FoundItemService;
import com.lostmedia.service.ItemSuggestionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.List;

@Tag(name = "Publicaciones", description = "Objetos encontrados: creación, consulta, filtros y gestión")
@RestController
@RequestMapping("/items")
public class ItemController {

    private final FoundItemService itemService;
    private final ItemSuggestionService suggestionService;

    public ItemController(FoundItemService itemService, ItemSuggestionService suggestionService) {
        this.itemService = itemService;
        this.suggestionService = suggestionService;
    }

    @Operation(summary = "Buscar y filtrar publicaciones (paginado)")
    @GetMapping
    public PageResponse<ItemSummaryResponse> search(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) ItemType type,
            @RequestParam(required = false) ItemCategory category,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String province,
            @RequestParam(required = false) ItemStatus status,
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lon,
            @RequestParam(required = false) Double radiusKm,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @PageableDefault(size = 12, sort = "createdAt", direction = Sort.Direction.DESC)
            Pageable pageable) {
        ItemSearchFilter filter = new ItemSearchFilter(keyword, type, category, city, province,
                status, lat, lon, radiusKm, fromDate);
        return itemService.search(filter, pageable);
    }

    @Operation(summary = "Sugerencias para el buscador de objetos (autocompletado)")
    @GetMapping("/suggestions")
    public List<ItemSuggestionResponse> suggestions(@RequestParam(name = "q", required = false) String query) {
        return suggestionService.suggest(query);
    }

    @Operation(summary = "Consultar el detalle de una publicación")
    @GetMapping("/{id}")
    public ItemDetailResponse getById(@PathVariable Long id) {
        return itemService.getDetail(id);
    }

    @Operation(summary = "Objetos relacionados (misma zona)")
    @GetMapping("/{id}/related")
    public List<ItemSummaryResponse> related(@PathVariable Long id) {
        return itemService.relatedItems(id);
    }

    @Operation(summary = "Posibles coincidencias (objeto perdido ↔ encontrado)")
    @GetMapping("/{id}/matches")
    public List<ItemSummaryResponse> matches(@PathVariable Long id) {
        return itemService.matches(id);
    }

    @Operation(summary = "Crear una publicación (imágenes obligatorias solo para objetos encontrados)")
    @PostMapping(consumes = "multipart/form-data")
    @ResponseStatus(HttpStatus.CREATED)
    public ItemDetailResponse create(
            @AuthenticationPrincipal AppUserPrincipal principal,
            @Valid @RequestPart("data") CreateItemRequest data,
            @RequestPart(value = "images", required = false) List<MultipartFile> images) {
        return itemService.create(principal.getId(), data, images);
    }

    @Operation(summary = "Editar una publicación propia")
    @PutMapping("/{id}")
    public ItemDetailResponse update(
            @AuthenticationPrincipal AppUserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody UpdateItemRequest request) {
        return itemService.update(principal.getId(), id, request);
    }

    @Operation(summary = "Cambiar el estado de una publicación propia")
    @PatchMapping("/{id}/status")
    public ItemDetailResponse updateStatus(
            @AuthenticationPrincipal AppUserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody UpdateStatusRequest request) {
        return itemService.updateStatus(principal.getId(), id, request.status());
    }

    @Operation(summary = "Eliminar una publicación propia")
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal AppUserPrincipal principal,
                       @PathVariable Long id) {
        itemService.delete(principal.getId(), id);
    }

    @Operation(summary = "Añadir imágenes a una publicación propia")
    @PostMapping(value = "/{id}/images", consumes = "multipart/form-data")
    public ItemDetailResponse addImages(
            @AuthenticationPrincipal AppUserPrincipal principal,
            @PathVariable Long id,
            @RequestPart("images") List<MultipartFile> images) {
        return itemService.addImages(principal.getId(), id, images);
    }

    @Operation(summary = "Eliminar una imagen de una publicación propia")
    @DeleteMapping("/{id}/images/{imageId}")
    public ItemDetailResponse deleteImage(
            @AuthenticationPrincipal AppUserPrincipal principal,
            @PathVariable Long id,
            @PathVariable Long imageId) {
        return itemService.deleteImage(principal.getId(), id, imageId);
    }
}
