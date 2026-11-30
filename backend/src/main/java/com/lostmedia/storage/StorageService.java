package com.lostmedia.storage;

import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

/**
 * Abstracción del almacenamiento de archivos.
 * La implementación local guarda en disco; podría sustituirse por S3 u otro
 * backend sin modificar el resto de la aplicación.
 */
public interface StorageService {

    /**
     * Almacena el archivo y devuelve el nombre único generado.
     */
    String store(MultipartFile file);

    /**
     * Carga un archivo previamente almacenado como recurso.
     */
    Resource loadAsResource(String filename);

    /**
     * Elimina un archivo. No falla si el archivo no existe.
     */
    void delete(String filename);
}
