package com.lostmedia.service;

import com.lostmedia.domain.ItemStatus;
import com.lostmedia.dto.item.ItemSuggestionResponse;
import com.lostmedia.repository.FoundItemRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Pageable;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ItemSuggestionServiceTest {

    @Mock
    FoundItemRepository itemRepository;

    @InjectMocks
    ItemSuggestionService service;

    @Test
    void textoDemasiadoCortoNoConsultaNada() {
        assertThat(service.suggest("l")).isEmpty();
        assertThat(service.suggest(null)).isEmpty();
        verifyNoInteractions(itemRepository);
    }

    @Test
    void publicadasPrimeroLuegoFrecuentesSinDuplicados() {
        when(itemRepository.findTitleSuggestions(eq("llav"), eq(ItemStatus.ARCHIVED), any(Pageable.class)))
                .thenReturn(List.of("Llaves de coche", "Llavero rojo con 3 llaves"));

        List<ItemSuggestionResponse> result = service.suggest("llav");

        assertThat(result).extracting(ItemSuggestionResponse::text)
                .startsWith("Llaves de coche", "Llavero rojo con 3 llaves")
                .contains("Llaves", "Llavero")
                .doesNotHaveDuplicates();
        assertThat(result.get(0).source()).isEqualTo(ItemSuggestionResponse.PUBLISHED);
        assertThat(result.get(2).source()).isEqualTo(ItemSuggestionResponse.COMMON);
        assertThat(result).hasSizeLessThanOrEqualTo(ItemSuggestionService.MAX_RESULTS);
    }

    @Test
    void frecuentesIgnoranTildesYPriorizanElInicio() {
        assertThat(service.matchCommon("movil")).contains("Teléfono móvil", "Funda de móvil");
        assertThat(service.matchCommon("gaf")).first().isEqualTo("Gafas");
        assertThat(service.matchCommon("sol")).containsExactly("Gafas de sol");
    }
}
