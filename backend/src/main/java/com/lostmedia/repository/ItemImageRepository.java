package com.lostmedia.repository;

import com.lostmedia.domain.ItemImage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ItemImageRepository extends JpaRepository<ItemImage, Long> {

    Optional<ItemImage> findByFilename(String filename);
}
