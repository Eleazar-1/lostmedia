package com.lostmedia.service;

import com.lostmedia.domain.*;
import com.lostmedia.repository.FoundItemRepository;
import com.lostmedia.repository.FoundItemSpecifications;
import com.lostmedia.repository.NotificationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;

/**
 * Cruza objetos perdidos con objetos encontrados.
 * Dos publicaciones pueden ser el mismo objeto si:
 * <ul>
 *   <li>una es PERDIDO y la otra ENCONTRADO, de usuarios distintos;</li>
 *   <li>tienen la misma categoría y la otra sigue disponible;</li>
 *   <li>están cerca (menos de {@value #MAX_DISTANCE_KM} km) o en la misma ciudad;</li>
 *   <li>no se encontró antes de perderse (con unos días de margen por si las fechas son aproximadas).</li>
 * </ul>
 */
@Service
public class MatchService {

    static final double MAX_DISTANCE_KM = 25;
    static final int DATE_TOLERANCE_DAYS = 3;
    static final int MAX_MATCHES = 12;

    private final FoundItemRepository itemRepository;
    private final NotificationRepository notificationRepository;

    public MatchService(FoundItemRepository itemRepository,
                        NotificationRepository notificationRepository) {
        this.itemRepository = itemRepository;
        this.notificationRepository = notificationRepository;
    }

    /** Publicaciones que pueden ser el mismo objeto, de la más cercana a la más lejana. */
    @Transactional(readOnly = true)
    public List<FoundItem> findMatches(FoundItem item) {
        List<FoundItem> candidates = itemRepository.findByTypeAndCategoryAndStatusAndOwnerIdNot(
                item.getType().opposite(), item.getCategory(), ItemStatus.AVAILABLE,
                item.getOwner().getId());

        return candidates.stream()
                .filter(c -> sameArea(item, c) && datesCompatible(item, c))
                .sorted(Comparator
                        .comparingDouble((FoundItem c) -> distanceOrMax(item, c))
                        .thenComparing(FoundItem::getCreatedAt, Comparator.reverseOrder()))
                .limit(MAX_MATCHES)
                .toList();
    }

    /**
     * Avisa a los dueños de las publicaciones que coinciden con una recién creada.
     *
     * @return número de coincidencias encontradas
     */
    @Transactional
    public int notifyMatches(FoundItem newItem) {
        List<FoundItem> matches = findMatches(newItem);
        for (FoundItem match : matches) {
            Notification n = new Notification();
            n.setUser(match.getOwner());
            n.setType(NotificationType.MATCH);
            n.setItem(newItem);
            n.setRelatedItem(match);
            notificationRepository.save(n);
        }
        return matches.size();
    }

    static boolean sameArea(FoundItem a, FoundItem b) {
        if (hasCoordinates(a) && hasCoordinates(b)) {
            return distanceKm(a, b) <= MAX_DISTANCE_KM;
        }
        return sameCity(a.getCity(), b.getCity());
    }

    static boolean datesCompatible(FoundItem a, FoundItem b) {
        FoundItem lost = a.getType() == ItemType.LOST ? a : b;
        FoundItem found = a.getType() == ItemType.FOUND ? a : b;
        if (lost.getFoundDate() == null || found.getFoundDate() == null) {
            return true;
        }
        return !found.getFoundDate().isBefore(lost.getFoundDate().minusDays(DATE_TOLERANCE_DAYS));
    }

    /** Compara ciudades sin tildes; "Alicante" coincide con "Alacant / Alicante". */
    static boolean sameCity(String a, String b) {
        if (a == null || b == null) {
            return false;
        }
        List<String> namesA = cityNames(a);
        return cityNames(b).stream().anyMatch(namesA::contains);
    }

    private static List<String> cityNames(String city) {
        return java.util.Arrays.stream(city.split("/"))
                .map(FoundItemSpecifications::normalize)
                .filter(s -> !s.isEmpty())
                .toList();
    }

    private static boolean hasCoordinates(FoundItem i) {
        return i.getLatitude() != null && i.getLongitude() != null;
    }

    private static double distanceOrMax(FoundItem a, FoundItem b) {
        return hasCoordinates(a) && hasCoordinates(b) ? distanceKm(a, b) : Double.MAX_VALUE;
    }

    /** Distancia en km entre dos publicaciones (fórmula del haversine). */
    static double distanceKm(FoundItem a, FoundItem b) {
        double dLat = Math.toRadians(b.getLatitude() - a.getLatitude());
        double dLon = Math.toRadians(b.getLongitude() - a.getLongitude());
        double h = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(a.getLatitude())) * Math.cos(Math.toRadians(b.getLatitude()))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
    }
}
