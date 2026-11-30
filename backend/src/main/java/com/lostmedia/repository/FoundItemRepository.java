package com.lostmedia.repository;

import com.lostmedia.domain.FoundItem;
import com.lostmedia.domain.ItemCategory;
import com.lostmedia.domain.ItemType;
import com.lostmedia.domain.ItemStatus;
import com.lostmedia.domain.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface FoundItemRepository
        extends JpaRepository<FoundItem, Long>, JpaSpecificationExecutor<FoundItem> {

    @EntityGraph(attributePaths = {"owner", "images"})
    Optional<FoundItem> findWithOwnerAndImagesById(Long id);

    // En consultas paginadas o con límite no se cargan las imágenes con JOIN: Hibernate tendría
    // que paginar en memoria (aviso HHH90003004). Se cargan por lotes (default_batch_fetch_size).
    @EntityGraph(attributePaths = {"owner"})
    Page<FoundItem> findByOwner(User owner, Pageable pageable);

    @EntityGraph(attributePaths = {"owner"})
    Page<FoundItem> findByOwnerAndStatus(User owner, ItemStatus status, Pageable pageable);

    long countByOwner(User owner);

    long countByOwnerAndStatus(User owner, ItemStatus status);

    @EntityGraph(attributePaths = {"owner"})
    List<FoundItem> findTop4ByCityIgnoreCaseAndStatusAndIdNot(
            String city, ItemStatus status, Long id);

    /** Candidatas a coincidir con una publicación: tipo contrario, misma categoría, de otro usuario. */
    @EntityGraph(attributePaths = {"owner", "images"})
    List<FoundItem> findByTypeAndCategoryAndStatusAndOwnerIdNot(
            ItemType type, ItemCategory category, ItemStatus status, Long ownerId);

    /**
     * Títulos distintos de publicaciones visibles que contienen el texto, sin distinguir
     * mayúsculas ni tildes. {@code text} debe llegar ya en minúsculas y sin tildes.
     */
    @Query("""
            select distinct f.title from FoundItem f
            where cast(function('translate', lower(f.title),
                               'áàäâãéèëêíìïîóòöôõúùüûñç', 'aaaaaeeeeiiiiooooouuuunc') as String)
                  like concat('%', :text, '%')
              and f.status <> :excluded
            order by f.title
            """)
    List<String> findTitleSuggestions(@Param("text") String text,
                                      @Param("excluded") ItemStatus excluded,
                                      Pageable pageable);
}
