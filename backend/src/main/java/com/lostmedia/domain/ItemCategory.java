package com.lostmedia.domain;

/**
 * Categorías disponibles para clasificar los objetos encontrados.
 */
public enum ItemCategory {
    ELECTRONICS("Electrónica"),
    KEYS("Llaves"),
    WALLETS_BAGS("Carteras y bolsos"),
    DOCUMENTS("Documentación"),
    CLOTHING("Ropa y accesorios"),
    JEWELRY("Joyas"),
    PETS("Mascotas"),
    SCHOOL("Material escolar"),
    SPORTS("Deportes"),
    OTHER("Otros");

    private final String label;

    ItemCategory(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
