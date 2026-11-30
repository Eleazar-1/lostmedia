package com.lostmedia.mapper;

import com.lostmedia.domain.FoundItem;
import com.lostmedia.domain.ItemImage;
import com.lostmedia.dto.item.ItemDetailResponse;
import com.lostmedia.dto.item.ItemImageResponse;
import com.lostmedia.dto.item.ItemSummaryResponse;
import com.lostmedia.dto.user.PublicUserResponse;
import com.lostmedia.storage.FileUrlResolver;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class ItemMapper {

    private final FileUrlResolver urlResolver;
    private final UserMapper userMapper;

    public ItemMapper(FileUrlResolver urlResolver, UserMapper userMapper) {
        this.urlResolver = urlResolver;
        this.userMapper = userMapper;
    }

    public ItemSummaryResponse toSummary(FoundItem item) {
        return new ItemSummaryResponse(
                item.getId(),
                item.getTitle(),
                item.getType().name(),
                item.getType().getLabel(),
                item.getCategory().name(),
                item.getCategory().getLabel(),
                item.getStatus().name(),
                item.getStatus().getLabel(),
                item.getCity(),
                item.getProvince(),
                item.getLocationText(),
                item.getFoundDate(),
                item.getCreatedAt(),
                item.getLatitude(),
                item.getLongitude(),
                urlResolver.url(primaryFilename(item)),
                item.getOwner().getUsername(),
                item.getOwner().getDisplayName());
    }

    public ItemDetailResponse toDetail(FoundItem item, long ownerPublished, long ownerRecovered) {
        List<ItemImageResponse> images = item.getImages().stream()
                .map(this::toImage)
                .toList();
        PublicUserResponse owner =
                userMapper.toPublicUser(item.getOwner(), ownerPublished, ownerRecovered);
        return new ItemDetailResponse(
                item.getId(),
                item.getTitle(),
                item.getDescription(),
                item.getType().name(),
                item.getType().getLabel(),
                item.getCategory().name(),
                item.getCategory().getLabel(),
                item.getStatus().name(),
                item.getStatus().getLabel(),
                item.getLocationText(),
                item.getCity(),
                item.getProvince(),
                item.getFoundDate(),
                item.getLatitude(),
                item.getLongitude(),
                item.getCreatedAt(),
                item.getUpdatedAt(),
                images,
                owner);
    }

    public ItemImageResponse toImage(ItemImage image) {
        return new ItemImageResponse(
                image.getId(),
                urlResolver.url(image.getFilename()),
                image.isPrimary(),
                image.getSortOrder());
    }

    private String primaryFilename(FoundItem item) {
        return item.getImages().stream()
                .filter(ItemImage::isPrimary)
                .map(ItemImage::getFilename)
                .findFirst()
                .orElseGet(() -> item.getImages().isEmpty()
                        ? null
                        : item.getImages().get(0).getFilename());
    }
}
