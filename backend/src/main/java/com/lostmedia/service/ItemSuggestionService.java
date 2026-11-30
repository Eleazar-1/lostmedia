package com.lostmedia.service;

import com.lostmedia.domain.ItemStatus;
import com.lostmedia.dto.item.ItemSuggestionResponse;
import com.lostmedia.repository.FoundItemRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.util.*;

/**
 * Sugerencias para el buscador de objetos (autocompletado).
 * Combina los títulos de objetos ya publicados con una lista de objetos que se pierden
 * con frecuencia, para que el buscador sugiera algo útil aunque haya pocas publicaciones.
 */
@Service
public class ItemSuggestionService {

    static final int MIN_LENGTH = 2;
    static final int MAX_RESULTS = 8;
    private static final int MAX_PUBLISHED = 5;

    /** Objetos que se pierden con frecuencia. */
    static final List<String> COMMON_OBJECTS = List.of(
            "Cartera", "Monedero", "Billetera", "Bolso", "Mochila", "Maleta", "Riñonera",
            "Llaves", "Llaves de casa", "Llaves de coche", "Llavero", "Mando de garaje",
            "Teléfono móvil", "iPhone", "Smartphone", "Funda de móvil", "Cargador",
            "Auriculares", "AirPods", "Auriculares inalámbricos", "Tablet", "iPad",
            "Ordenador portátil", "Cámara de fotos", "Smartwatch", "Reloj", "Pendrive",
            "DNI", "Pasaporte", "Carnet de conducir", "Tarjeta de crédito", "Tarjeta sanitaria",
            "Tarjeta de transporte", "Abono transporte", "Documentación",
            "Gafas", "Gafas de sol", "Gafas graduadas", "Paraguas", "Gorra", "Gorro", "Bufanda",
            "Guantes", "Chaqueta", "Abrigo", "Sudadera", "Zapatillas",
            "Anillo", "Alianza", "Collar", "Pulsera", "Pendientes", "Cadena de oro",
            "Perro", "Gato", "Correa de perro",
            "Estuche", "Libro", "Cuaderno", "Agenda", "Calculadora",
            "Balón", "Raqueta", "Bicicleta", "Patinete", "Casco",
            "Peluche", "Chupete", "Botella de agua", "Táper", "Neceser"
    );

    private final FoundItemRepository itemRepository;

    public ItemSuggestionService(FoundItemRepository itemRepository) {
        this.itemRepository = itemRepository;
    }

    @Transactional(readOnly = true)
    public List<ItemSuggestionResponse> suggest(String query) {
        String text = query == null ? "" : query.trim().replace("%", "").replace("_", "");
        if (text.length() < MIN_LENGTH) {
            return List.of();
        }

        // Clave normalizada -> sugerencia; conserva el orden y evita duplicados.
        Map<String, ItemSuggestionResponse> result = new LinkedHashMap<>();

        List<String> titles = itemRepository.findTitleSuggestions(
                normalize(text), ItemStatus.ARCHIVED, PageRequest.of(0, MAX_PUBLISHED));
        for (String title : titles) {
            result.putIfAbsent(normalize(title),
                    new ItemSuggestionResponse(title, ItemSuggestionResponse.PUBLISHED));
        }

        for (String common : matchCommon(text)) {
            if (result.size() >= MAX_RESULTS) {
                break;
            }
            result.putIfAbsent(normalize(common),
                    new ItemSuggestionResponse(common, ItemSuggestionResponse.COMMON));
        }

        return new ArrayList<>(result.values());
    }

    /**
     * Objetos frecuentes que contienen el texto, sin distinguir mayúsculas ni tildes.
     * Primero los que empiezan por el texto, después los que lo contienen al inicio de
     * una palabra y por último el resto.
     */
    List<String> matchCommon(String text) {
        String q = normalize(text);
        return COMMON_OBJECTS.stream()
                .filter(o -> normalize(o).contains(q))
                .sorted(Comparator.comparingInt(o -> rank(normalize(o), q)))
                .toList();
    }

    private static int rank(String candidate, String q) {
        if (candidate.startsWith(q)) return 0;
        if (candidate.contains(" " + q)) return 1;
        return 2;
    }

    static String normalize(String s) {
        return Normalizer.normalize(s, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .trim();
    }
}
