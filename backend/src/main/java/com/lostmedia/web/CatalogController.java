package com.lostmedia.web;

import com.lostmedia.domain.ItemCategory;
import com.lostmedia.domain.ItemStatus;
import com.lostmedia.dto.common.CatalogOption;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Arrays;
import java.util.List;

@Tag(name = "Catálogo", description = "Categorías y estados disponibles")
@RestController
@RequestMapping("/catalog")
public class CatalogController {

    @Operation(summary = "Listar las categorías de objetos")
    @GetMapping("/categories")
    public List<CatalogOption> categories() {
        return Arrays.stream(ItemCategory.values())
                .map(c -> new CatalogOption(c.name(), c.getLabel()))
                .toList();
    }

    @Operation(summary = "Listar los estados de las publicaciones")
    @GetMapping("/statuses")
    public List<CatalogOption> statuses() {
        return Arrays.stream(ItemStatus.values())
                .map(s -> new CatalogOption(s.name(), s.getLabel()))
                .toList();
    }
}
