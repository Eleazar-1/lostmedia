package com.lostmedia.storage;

import com.lostmedia.config.StorageProperties;
import com.lostmedia.exception.BadRequestException;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Set;
import java.util.UUID;

/**
 * Almacenamiento de imágenes en el sistema de archivos local.
 * La carpeta se monta como volumen de Docker para que persista.
 */
@Service
@ConditionalOnProperty(name = "app.storage.type", havingValue = "local", matchIfMissing = true)
public class LocalStorageService implements StorageService {

    private static final Logger log = LoggerFactory.getLogger(LocalStorageService.class);

    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/jpeg", "image/png", "image/webp", "image/gif");

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(
            "jpg", "jpeg", "png", "webp", "gif");

    private final Path root;

    public LocalStorageService(StorageProperties properties) {
        this.root = Paths.get(properties.getLocation()).toAbsolutePath().normalize();
    }

    @PostConstruct
    void init() {
        try {
            Files.createDirectories(root);
            log.info("Almacenamiento de imágenes en: {}", root);
        } catch (IOException e) {
            throw new IllegalStateException("No se pudo crear la carpeta de almacenamiento: " + root, e);
        }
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
        String extension = extension(file.getOriginalFilename());
        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            extension = switch (contentType.toLowerCase()) {
                case "image/png" -> "png";
                case "image/webp" -> "webp";
                case "image/gif" -> "gif";
                default -> "jpg";
            };
        }
        String filename = UUID.randomUUID().toString().replace("-", "") + "." + extension;
        Path target = root.resolve(filename).normalize();

        if (!target.getParent().equals(root)) {
            throw new BadRequestException("Nombre de archivo no válido");
        }
        try {
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new IllegalStateException("No se pudo guardar la imagen", e);
        }
        return filename;
    }

    @Override
    public Resource loadAsResource(String filename) {
        try {
            Path file = safeResolve(filename);
            Resource resource = new UrlResource(file.toUri());
            if (resource.exists() && resource.isReadable()) {
                return resource;
            }
            return null;
        } catch (MalformedURLException e) {
            return null;
        }
    }

    @Override
    public void delete(String filename) {
        try {
            Path file = safeResolve(filename);
            Files.deleteIfExists(file);
        } catch (IOException e) {
            log.warn("No se pudo eliminar el archivo {}: {}", filename, e.getMessage());
        }
    }

    private Path safeResolve(String filename) {
        Path resolved = root.resolve(filename).normalize();
        if (!resolved.startsWith(root)) {
            throw new BadRequestException("Ruta de archivo no válida");
        }
        return resolved;
    }

    private String extension(String originalName) {
        String ext = StringUtils.getFilenameExtension(originalName);
        return ext == null ? "" : ext.toLowerCase();
    }
}
