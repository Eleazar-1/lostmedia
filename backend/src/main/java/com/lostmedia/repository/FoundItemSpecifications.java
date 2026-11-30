package com.lostmedia.repository;

import com.lostmedia.domain.FoundItem;
import com.lostmedia.domain.ItemCategory;
import com.lostmedia.domain.ItemStatus;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;

/**
 * Construye dinámicamente los filtros de búsqueda de publicaciones.
 * Todos los filtros son combinables entre sí.
 */
public final class FoundItemSpecifications {

    private FoundItemSpecifications() {
    }

    public static Specification<FoundItem> withFilters(
            String keyword,
            ItemCategory category,
            String city,
            String province,
            ItemStatus status) {

        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (keyword != null && !keyword.isBlank()) {
                String like = "%" + keyword.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("title")), like),
                        cb.like(cb.lower(root.get("description")), like)
                ));
            }
            if (category != null) {
                predicates.add(cb.equal(root.get("category"), category));
            }
            if (city != null && !city.isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("city")), city.trim().toLowerCase()));
            }
            if (province != null && !province.isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("province")), province.trim().toLowerCase()));
            }
            if (status != null) {
                // Estado explícito solicitado
                predicates.add(cb.equal(root.get("status"), status));
            } else {
                // Por defecto, el catálogo público no muestra objetos archivados.
                predicates.add(cb.notEqual(root.get("status"), ItemStatus.ARCHIVED));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
