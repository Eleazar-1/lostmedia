package com.lostmedia.storage;

import com.lostmedia.config.StorageProperties;
import org.springframework.stereotype.Component;

/**
 * Construye las URLs públicas de las imágenes.
 * El backend se publica bajo el contexto /api, por lo que las imágenes se
 * sirven en /api{public-base-path}/{filename}.
 */
@Component
public class FileUrlResolver {

    private final String prefix;

    public FileUrlResolver(StorageProperties properties) {
        // context-path = /api (ver application.yml)
        String base = properties.getPublicBasePath();
        if (!base.startsWith("/")) {
            base = "/" + base;
        }
        this.prefix = "/api" + base;
    }

    public String url(String filename) {
        if (filename == null || filename.isBlank()) {
            return null;
        }
        // Con Cloudinary se guarda la URL absoluta: se devuelve sin tocar.
        if (filename.startsWith("http://") || filename.startsWith("https://")) {
            return filename;
        }
        return prefix + "/" + filename;
    }
}
