package com.lostmedia.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Propiedades de almacenamiento de archivos (app.storage.*).
 */
@ConfigurationProperties(prefix = "app.storage")
public class StorageProperties {

    /** Carpeta donde se guardan las imágenes. */
    private String location = "./data/uploads";

    /** Ruta pública bajo /api desde la que se sirven las imágenes. */
    private String publicBasePath = "/files";

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    public String getPublicBasePath() {
        return publicBasePath;
    }

    public void setPublicBasePath(String publicBasePath) {
        this.publicBasePath = publicBasePath;
    }
}
