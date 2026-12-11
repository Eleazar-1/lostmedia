package com.lostmedia.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Propiedades de almacenamiento de archivos (app.storage.*).
 */
@ConfigurationProperties(prefix = "app.storage")
public class StorageProperties {

    /** Tipo de almacenamiento: "local" (disco) o "cloudinary" (nube). */
    private String type = "local";

    /** Carpeta donde se guardan las imágenes (solo almacenamiento local). */
    private String location = "./data/uploads";

    /** Ruta pública bajo /api desde la que se sirven las imágenes (solo local). */
    private String publicBasePath = "/files";

    /** Carpeta dentro de Cloudinary donde se suben las imágenes. */
    private String cloudinaryFolder = "lostmedia";

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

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

    public String getCloudinaryFolder() {
        return cloudinaryFolder;
    }

    public void setCloudinaryFolder(String cloudinaryFolder) {
        this.cloudinaryFolder = cloudinaryFolder;
    }
}
