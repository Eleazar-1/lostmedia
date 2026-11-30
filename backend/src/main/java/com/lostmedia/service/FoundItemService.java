package com.lostmedia.service;

import com.lostmedia.domain.*;
import com.lostmedia.dto.common.PageResponse;
import com.lostmedia.dto.item.*;
import com.lostmedia.exception.BadRequestException;
import com.lostmedia.exception.ForbiddenException;
import com.lostmedia.exception.ResourceNotFoundException;
import com.lostmedia.mapper.ItemMapper;
import com.lostmedia.repository.FoundItemRepository;
import com.lostmedia.repository.FoundItemSpecifications;
import com.lostmedia.storage.StorageService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Service
public class FoundItemService {

    private static final int MAX_IMAGES = 6;

    private final FoundItemRepository itemRepository;
    private final UserService userService;
    private final StorageService storageService;
    private final ItemMapper itemMapper;
    private final MatchService matchService;

    public FoundItemService(FoundItemRepository itemRepository,
                            UserService userService,
                            StorageService storageService,
                            ItemMapper itemMapper,
                            MatchService matchService) {
        this.itemRepository = itemRepository;
        this.userService = userService;
        this.storageService = storageService;
        this.itemMapper = itemMapper;
        this.matchService = matchService;
    }

    // ---------------------------------------------------------------- Lectura

    @Transactional(readOnly = true)
    public PageResponse<ItemSummaryResponse> search(ItemSearchFilter filter, Pageable pageable) {
        Page<FoundItem> page = itemRepository.findAll(
                FoundItemSpecifications.withFilters(filter), pageable);
        return PageResponse.from(page, itemMapper::toSummary);
    }

    @Transactional(readOnly = true)
    public ItemDetailResponse getDetail(Long id) {
        FoundItem item = itemRepository.findWithOwnerAndImagesById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Publicación no encontrada"));
        long published = itemRepository.countByOwner(item.getOwner());
        long recovered = itemRepository.countByOwnerAndStatus(item.getOwner(), ItemStatus.RECOVERED);
        return itemMapper.toDetail(item, published, recovered);
    }

    @Transactional(readOnly = true)
    public List<ItemSummaryResponse> relatedItems(Long id) {
        FoundItem item = itemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Publicación no encontrada"));
        return itemRepository.findTop4ByCityIgnoreCaseAndStatusAndIdNot(
                        item.getCity(), ItemStatus.AVAILABLE, item.getId())
                .stream()
                .map(itemMapper::toSummary)
                .toList();
    }

    /** Publicaciones que pueden ser el mismo objeto (perdido ↔ encontrado). */
    @Transactional(readOnly = true)
    public List<ItemSummaryResponse> matches(Long id) {
        FoundItem item = itemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Publicación no encontrada"));
        return matchService.findMatches(item).stream()
                .map(itemMapper::toSummary)
                .toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<ItemSummaryResponse> listByOwner(Long ownerId, ItemStatus status,
                                                         Pageable pageable) {
        User owner = userService.getEntity(ownerId);
        Page<FoundItem> page = (status == null)
                ? itemRepository.findByOwner(owner, pageable)
                : itemRepository.findByOwnerAndStatus(owner, status, pageable);
        return PageResponse.from(page, itemMapper::toSummary);
    }

    // ---------------------------------------------------------------- Escritura

    @Transactional
    public ItemDetailResponse create(Long userId, CreateItemRequest request,
                                     List<MultipartFile> images) {
        ItemType type = request.type() != null ? request.type() : ItemType.FOUND;
        List<MultipartFile> files = images == null ? List.of()
                : images.stream().filter(f -> f != null && !f.isEmpty()).toList();
        // Quien encuentra algo tiene el objeto delante y puede fotografiarlo;
        // quien lo ha perdido puede no tener ninguna foto.
        if (type == ItemType.FOUND && files.isEmpty()) {
            throw new BadRequestException("Debes subir al menos una fotografía del objeto");
        }
        if (files.size() > MAX_IMAGES) {
            throw new BadRequestException("Puedes subir un máximo de " + MAX_IMAGES + " imágenes");
        }

        User owner = userService.getEntity(userId);
        FoundItem item = new FoundItem();
        item.setOwner(owner);
        item.setType(type);
        applyRequest(item, request.title(), request.description(), request.category(),
                request.locationText(), request.city(), request.province(), request.foundDate(),
                request.latitude(), request.longitude());
        item.setStatus(ItemStatus.AVAILABLE);

        attachImages(item, files, 0);

        FoundItem saved = itemRepository.save(item);
        matchService.notifyMatches(saved);
        return getDetail(saved.getId());
    }

    @Transactional
    public ItemDetailResponse update(Long userId, Long itemId, UpdateItemRequest request) {
        FoundItem item = getOwnedItem(userId, itemId);
        applyRequest(item, request.title(), request.description(), request.category(),
                request.locationText(), request.city(), request.province(), request.foundDate(),
                request.latitude(), request.longitude());
        return getDetail(item.getId());
    }

    @Transactional
    public ItemDetailResponse updateStatus(Long userId, Long itemId, ItemStatus status) {
        FoundItem item = getOwnedItem(userId, itemId);
        item.setStatus(status);
        return getDetail(item.getId());
    }

    @Transactional
    public void delete(Long userId, Long itemId) {
        FoundItem item = getOwnedItem(userId, itemId);
        List<String> filenames = item.getImages().stream().map(ItemImage::getFilename).toList();
        itemRepository.delete(item);
        itemRepository.flush();
        filenames.forEach(storageService::delete);
    }

    @Transactional
    public ItemDetailResponse addImages(Long userId, Long itemId, List<MultipartFile> images) {
        FoundItem item = getOwnedItem(userId, itemId);
        if (images == null || images.isEmpty()) {
            throw new BadRequestException("No se ha enviado ninguna imagen");
        }
        if (item.getImages().size() + images.size() > MAX_IMAGES) {
            throw new BadRequestException("Una publicación no puede tener más de " + MAX_IMAGES + " imágenes");
        }
        attachImages(item, images, item.getImages().size());
        return getDetail(item.getId());
    }

    @Transactional
    public ItemDetailResponse deleteImage(Long userId, Long itemId, Long imageId) {
        FoundItem item = getOwnedItem(userId, itemId);
        ItemImage target = item.getImages().stream()
                .filter(img -> img.getId().equals(imageId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Imagen no encontrada"));

        if (item.getType() == ItemType.FOUND && item.getImages().size() == 1) {
            throw new BadRequestException("La publicación debe conservar al menos una imagen");
        }

        boolean wasPrimary = target.isPrimary();
        String filename = target.getFilename();
        item.removeImage(target);

        if (wasPrimary && !item.getImages().isEmpty()) {
            item.getImages().get(0).setPrimary(true);
        }
        itemRepository.flush();
        storageService.delete(filename);
        return getDetail(item.getId());
    }

    // ---------------------------------------------------------------- Helpers

    public FoundItem getOwnedItem(Long userId, Long itemId) {
        FoundItem item = itemRepository.findWithOwnerAndImagesById(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Publicación no encontrada"));
        if (!item.getOwner().getId().equals(userId)) {
            throw new ForbiddenException("No puedes modificar una publicación que no es tuya");
        }
        return item;
    }

    private void attachImages(FoundItem item, List<MultipartFile> images, int startOrder) {
        boolean hasPrimary = item.getImages().stream().anyMatch(ItemImage::isPrimary);
        int order = startOrder;
        for (MultipartFile file : images) {
            if (file == null || file.isEmpty()) {
                continue;
            }
            String filename = storageService.store(file);
            ItemImage image = new ItemImage();
            image.setFilename(filename);
            image.setOriginalName(file.getOriginalFilename());
            image.setContentType(file.getContentType());
            image.setSizeBytes(file.getSize());
            image.setSortOrder(order++);
            if (!hasPrimary) {
                image.setPrimary(true);
                hasPrimary = true;
            }
            item.addImage(image);
        }
        if (item.getType() == ItemType.FOUND && item.getImages().isEmpty()) {
            throw new BadRequestException("Debes subir al menos una fotografía válida");
        }
    }

    private void applyRequest(FoundItem item, String title, String description,
                              ItemCategory category, String locationText, String city,
                              String province, java.time.LocalDate foundDate,
                              Double latitude, Double longitude) {
        item.setTitle(title.trim());
        item.setDescription(description.trim());
        item.setCategory(category);
        item.setLocationText(locationText.trim());
        item.setCity(city.trim());
        item.setProvince(province.trim());
        item.setFoundDate(foundDate);
        item.setLatitude(latitude);
        item.setLongitude(longitude);
    }
}
