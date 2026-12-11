package com.lostmedia.storage;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import com.lostmedia.config.StorageProperties;
import com.lostmedia.exception.BadRequestException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Map;
import java.util.Set;

/**
 * Almacenamiento de imágenes en Cloudinary (nube).
 *
 * <p>Se activa con {@code app.storage.type=cloudinary}. Las credenciales se leen
 * de la variable de entorno estándar {@code CLOUDINARY_URL}
 * (formato {@code cloudinary://api_key:api_secret@cloud_name}).</p>
 *
 * <p>{@link #store} devuelve la URL HTTPS pública de la imagen, que se guarda tal
 * cual; {@link FileUrlResolver} la reconoce como absoluta y la sirve sin cambios.</p>
 */
@Service
@ConditionalOnProperty(name = "app.storage.type", havingValue = "cloudinary")
public class CloudinaryStorageService implements StorageService {

    private static final Logger log = LoggerFactory.getLogger(CloudinaryStorageService.class);

    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/jpeg", "image/png", "image/webp", "image/gif");

    private final Cloudinary cloudinary;
    private final String folder;

    public CloudinaryStorageService(StorageProperties properties,
                                    org.springframework.core.env.Environment env) {
        String cloudinaryUrl = env.getProperty("CLOUDINARY_URL");
        if (cloudinaryUrl == null || cloudinaryUrl.isBlank()) {
            throw new IllegalStateException(
                    "Falta la variable de entorno CLOUDINARY_URL (necesaria con app.storage.type=cloudinary)");
        }
        this.cloudinary = new Cloudinary(cloudinaryUrl);
        this.folder = properties.getCloudinaryFolder();
        log.info("Almacenamiento de imágenes en Cloudinary (carpeta '{}')", folder);
    }

    @Override
    public String store(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("El archivo de imagen está vacío");
        }
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_CONTENT_TYPES.contains(contentType.toLowerCase())) {
            throw new BadRequestException(
                    "Formato de imagen no permitido. Usa JPG, PNG, WEBP o GIF");
        }
        try {
            Map<?, ?> result = cloudinary.uploader().upload(file.getBytes(), ObjectUtils.asMap(
                    "folder", folder,
                    "resource_type", "image"));
            Object secureUrl = result.get("secure_url");
            if (secureUrl == null) {
                throw new IllegalStateException("Cloudinary no devolvió la URL de la imagen");
            }
            return secureUrl.toString();
        } catch (IOException e) {
            throw new IllegalStateException("No se pudo subir la imagen a Cloudinary", e);
        }
    }

    @Override
    public Resource loadAsResource(String filename) {
        // Las imágenes las sirve Cloudinary directamente por su URL; no pasan por el backend.
        return null;
    }

    @Override
    public void delete(String reference) {
        String publicId = extractPublicId(reference);
        if (publicId == null) {
            return;
        }
        try {
            cloudinary.uploader().destroy(publicId, ObjectUtils.emptyMap());
        } catch (Exception e) {
            log.warn("No se pudo eliminar la imagen de Cloudinary ({}): {}", publicId, e.getMessage());
        }
    }

    /**
     * Obtiene el public_id a partir de una URL de Cloudinary, por ejemplo
     * {@code https://res.cloudinary.com/demo/image/upload/v1700000000/lostmedia/abc.jpg}
     * → {@code lostmedia/abc}.
     */
    private String extractPublicId(String url) {
        if (url == null || !url.contains("/upload/")) {
            return null;
        }
        String afterUpload = url.substring(url.indexOf("/upload/") + "/upload/".length());
        // Quita el segmento de versión "vNNNN/" si está presente.
        if (afterUpload.matches("^v\\d+/.*")) {
            afterUpload = afterUpload.substring(afterUpload.indexOf('/') + 1);
        }
        // Quita la extensión.
        int dot = afterUpload.lastIndexOf('.');
        if (dot > 0) {
            afterUpload = afterUpload.substring(0, dot);
        }
        return afterUpload.isBlank() ? null : afterUpload;
    }
}
