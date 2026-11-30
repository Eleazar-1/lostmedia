package com.lostmedia.domain;

/**
 * Estados posibles de una publicación de objeto encontrado.
 */
public enum ItemStatus {
    AVAILABLE("Disponible"),
    IN_RECOVERY("En proceso de recuperación"),
    RECOVERED("Recuperado"),
    ARCHIVED("Archivado");

    private final String label;

    ItemStatus(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
