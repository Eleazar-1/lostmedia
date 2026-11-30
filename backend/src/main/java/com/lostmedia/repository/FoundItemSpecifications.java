package com.lostmedia.repository;

import com.lostmedia.domain.FoundItem;
import com.lostmedia.domain.ItemStatus;
import com.lostmedia.dto.item.ItemSearchFilter;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import org.springframework.data.jpa.domain.Specification;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Construye dinámicamente los filtros de búsqueda de publicaciones.
 * Todos los filtros son combinables entre sí.
 * Las comparaciones de texto no distinguen mayúsculas ni tildes ("Valencia" = "València").
 */
public final class FoundItemSpecifications {

    /** Letras con tilde y su equivalente sin tilde, para translate() de PostgreSQL. */
    static final String ACCENTED = "áàäâãéèëêíìïîóòöôõúùüûñç";
    static final String PLAIN = "aaaaaeeeeiiiiooooouuuunc";

    /** Kilómetros por grado de latitud. */
    private static final double KM_PER_DEGREE = 111.32;

    private FoundItemSpecifications() {
    }

    public static Specification<FoundItem> withFilters(ItemSearchFilter f) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (notBlank(f.keyword())) {
                String like = "%" + normalize(f.keyword()) + "%";
                predicates.add(cb.or(
                        cb.like(plain(cb, root.get("title")), like),
                        cb.like(plain(cb, root.get("description")), like)
                ));
            }
            if (f.type() != null) {
                predicates.add(cb.equal(root.get("type"), f.type()));
            }
            if (f.category() != null) {
                predicates.add(cb.equal(root.get("category"), f.category()));
            }

            // Ubicación: por distancia a un punto y/o por nombre de ciudad.
            // Con ambos, la distancia manda; el nombre solo recupera las publicaciones de esa
            // ciudad que no tienen coordenadas (y que por tanto no se pueden medir).
            Predicate byCity = notBlank(f.city()) ? cityMatches(cb, root, f.city()) : null;
            Predicate byDistance = f.hasLocation() ? withinRadius(cb, root, f) : null;
            if (byCity != null && byDistance != null) {
                Predicate noCoordinates = cb.or(cb.isNull(root.get("latitude")), cb.isNull(root.get("longitude")));
                predicates.add(cb.or(byDistance, cb.and(byCity, noCoordinates)));
            } else if (byCity != null) {
                predicates.add(byCity);
            } else if (byDistance != null) {
                predicates.add(byDistance);
            }

            if (notBlank(f.province())) {
                predicates.add(cb.equal(plain(cb, root.get("province")), normalize(f.province())));
            }
            if (f.fromDate() != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("foundDate"), f.fromDate()));
            }
            if (f.status() != null) {
                // Estado explícito solicitado
                predicates.add(cb.equal(root.get("status"), f.status()));
            } else {
                // Por defecto, el catálogo público no muestra objetos archivados.
                predicates.add(cb.notEqual(root.get("status"), ItemStatus.ARCHIVED));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    /**
     * La ciudad coincide sin tildes ni mayúsculas. También acepta los nombres bilingües
     * que devuelve OpenStreetMap: "Alicante" coincide con "Alacant / Alicante".
     */
    private static Predicate cityMatches(CriteriaBuilder cb, Root<FoundItem> root, String city) {
        String q = normalize(city);
        Expression<String> c = plain(cb, root.get("city"));
        return cb.or(
                cb.equal(c, q),
                cb.like(c, q + " / %"),
                cb.like(c, "% / " + q));
    }

    /**
     * Distancia aproximada (proyección equirectangular): suficientemente precisa para
     * radios de hasta unos cientos de kilómetros y sin funciones trigonométricas en SQL.
     */
    private static Predicate withinRadius(CriteriaBuilder cb, Root<FoundItem> root, ItemSearchFilter f) {
        double cosLat = Math.cos(Math.toRadians(f.latitude()));
        Expression<Double> lat = root.get("latitude");
        Expression<Double> lon = root.get("longitude");

        Expression<Double> dy = cb.prod(cb.diff(lat, f.latitude()), KM_PER_DEGREE);
        Expression<Double> dx = cb.prod(cb.diff(lon, f.longitude()), KM_PER_DEGREE * cosLat);
        Expression<Double> dist2 = cb.sum(cb.prod(dx, dx), cb.prod(dy, dy));

        return cb.and(
                cb.isNotNull(lat),
                cb.isNotNull(lon),
                cb.le(dist2, f.radiusKm() * f.radiusKm()));
    }

    /** lower() + quitar tildes en la base de datos. */
    static Expression<String> plain(CriteriaBuilder cb, Expression<String> value) {
        return cb.function("translate", String.class,
                cb.lower(value), cb.literal(ACCENTED), cb.literal(PLAIN));
    }

    /** Minúsculas y sin tildes en Java (equivalente a {@link #plain}). */
    public static String normalize(String s) {
        return Normalizer.normalize(s.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT);
    }

    private static boolean notBlank(String s) {
        return s != null && !s.isBlank();
    }
}
