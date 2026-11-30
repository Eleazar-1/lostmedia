package com.lostmedia.dto.item;

/**
 * Sugerencia para el buscador de objetos.
 *
 * @param text   texto sugerido (se coloca tal cual en el buscador)
 * @param source PUBLISHED si coincide con un objeto ya publicado; COMMON si es un objeto
 *               que se pierde con frecuencia (lista predefinida)
 */
public record ItemSuggestionResponse(String text, String source) {

    public static final String PUBLISHED = "PUBLISHED";
    public static final String COMMON = "COMMON";
}
