package com.lostmedia.domain;

/**
 * Tipo de publicación: un objeto que alguien ha encontrado o uno que alguien ha perdido.
 */
public enum ItemType {
    FOUND("Encontrado"),
    LOST("Perdido");

    private final String label;

    ItemType(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }

    public ItemType opposite() {
        return this == FOUND ? LOST : FOUND;
    }
}
