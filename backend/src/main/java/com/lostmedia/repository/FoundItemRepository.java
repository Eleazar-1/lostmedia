package com.lostmedia.repository;

import com.lostmedia.domain.FoundItem;
import com.lostmedia.domain.ItemStatus;
import com.lostmedia.domain.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.Optional;

public interface FoundItemRepository
        extends JpaRepository<FoundItem, Long>, JpaSpecificationExecutor<FoundItem> {

    @EntityGraph(attributePaths = {"owner", "images"})
    Optional<FoundItem> findWithOwnerAndImagesById(Long id);

    @EntityGraph(attributePaths = {"owner", "images"})
    Page<FoundItem> findByOwner(User owner, Pageable pageable);

    @EntityGraph(attributePaths = {"owner", "images"})
    Page<FoundItem> findByOwnerAndStatus(User owner, ItemStatus status, Pageable pageable);

    long countByOwner(User owner);

    long countByOwnerAndStatus(User owner, ItemStatus status);

    @EntityGraph(attributePaths = {"owner", "images"})
    List<FoundItem> findTop4ByCityIgnoreCaseAndStatusAndIdNot(
            String city, ItemStatus status, Long id);
}
