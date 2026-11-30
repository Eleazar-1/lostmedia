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

    public FoundItemService(FoundItemRepository itemRepository,
                            UserService userService,
                            StorageService storageService,
                            ItemMapper itemMapper) {
        this.itemRepository = itemRepository;
        this.userService = userService;
        this.storageService = storageService;
        this.itemMapper = itemMapper;
    }

    // ---------------------------------------------------------------- Lectura

    @Transactional(readOnly = true)
    public PageResponse<ItemSummaryResponse> search(String keyword, ItemCategory category,
                                                    String city, String province,
                                                    ItemStatus status, Pageable pageable) {
        Page<FoundItem> page = itemRepository.findAll(
                FoundItemSpecifications.withFilters(keyword, category, city, province, status),
                pageable);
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
        if (images == null || images.isEmpty()) {
            throw new BadRequestException("Debes subir al menos una fotografía del objeto");
        }
        if (images.size() > MAX_IMAGES) {
            throw new BadRequestException("Puedes subir un máximo de " + MAX_IMAGES + " imágenes");
        }

        User owner = userService.getEntity(userId);
        FoundItem item = new FoundItem();
        item.setOwner(owner);
        applyRequest(item, request.title(), request.description(), request.category(),
                request.locationText(), request.city(), request.province(), request.foundDate(),
                request.latitude(), request.longitude());
        item.setStatus(ItemStatus.AVAILABLE);

        attachImages(item, images, 0);

        FoundItem saved = itemRepository.save(item);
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

        if (item.getImages().size() == 1) {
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
        if (item.getImages().isEmpty()) {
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
