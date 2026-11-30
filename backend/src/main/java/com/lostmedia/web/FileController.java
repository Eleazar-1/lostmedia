package com.lostmedia.web;

import com.lostmedia.exception.ResourceNotFoundException;
import com.lostmedia.storage.StorageService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

@Tag(name = "Archivos", description = "Servir imágenes almacenadas")
@RestController
public class FileController {

    private final StorageService storageService;

    public FileController(StorageService storageService) {
        this.storageService = storageService;
    }

    @Operation(summary = "Descargar/servir una imagen por su nombre de archivo")
    @GetMapping("/files/{filename:.+}")
    public ResponseEntity<Resource> serve(@PathVariable String filename) {
        Resource resource = storageService.loadAsResource(filename);
        if (resource == null) {
            throw new ResourceNotFoundException("Imagen no encontrada");
        }
        String contentType = MediaTypeFactory.getMediaType(resource)
                .map(Object::toString)
                .orElse("application/octet-stream");
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_TYPE, contentType)
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePublic())
                .body(resource);
    }
}
