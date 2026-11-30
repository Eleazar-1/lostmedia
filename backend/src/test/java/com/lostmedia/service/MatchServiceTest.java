package com.lostmedia.service;

import com.lostmedia.domain.*;
import com.lostmedia.repository.FoundItemRepository;
import com.lostmedia.repository.NotificationRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.lang.reflect.Field;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MatchServiceTest {

    @Mock
    FoundItemRepository itemRepository;

    @Mock
    NotificationRepository notificationRepository;

    @InjectMocks
    MatchService matchService;

    private static final LocalDate TODAY = LocalDate.of(2026, 11, 30);

    private static User user(long id) throws Exception {
        User u = new User();
        Field f = User.class.getDeclaredField("id");
        f.setAccessible(true);
        f.set(u, id);
        return u;
    }

    private static FoundItem item(User owner, ItemType type, String city, Double lat, Double lon,
                                  LocalDate date) throws Exception {
        FoundItem i = new FoundItem();
        i.setOwner(owner);
        i.setType(type);
        i.setCategory(ItemCategory.KEYS);
        i.setCity(city);
        i.setLatitude(lat);
        i.setLongitude(lon);
        i.setFoundDate(date);
        Field f = FoundItem.class.getDeclaredField("createdAt");
        f.setAccessible(true);
        f.set(i, Instant.now());
        return i;
    }

    @Test
    void ciudadesIgualesSinTildesYBilingues() {
        assertThat(MatchService.sameCity("València", "Valencia")).isTrue();
        assertThat(MatchService.sameCity("Alacant / Alicante", "alicante")).isTrue();
        assertThat(MatchService.sameCity("Madrid", "Málaga")).isFalse();
    }

    @Test
    void noPuedeEncontrarseAntesDePerderse() throws Exception {
        User a = user(1);
        FoundItem lost = item(a, ItemType.LOST, "Madrid", null, null, TODAY);
        assertThat(MatchService.datesCompatible(lost,
                item(a, ItemType.FOUND, "Madrid", null, null, TODAY.plusDays(2)))).isTrue();
        assertThat(MatchService.datesCompatible(lost,
                item(a, ItemType.FOUND, "Madrid", null, null, TODAY.minusDays(2)))).isTrue();
        assertThat(MatchService.datesCompatible(lost,
                item(a, ItemType.FOUND, "Madrid", null, null, TODAY.minusDays(10)))).isFalse();
    }

    @Test
    void conCoordenadasSeUsaLaDistancia() throws Exception {
        User a = user(1);
        FoundItem valencia = item(a, ItemType.LOST, "València", 39.4699, -0.3763, TODAY);
        FoundItem cerca = item(a, ItemType.FOUND, "Mislata", 39.4750, -0.4170, TODAY);   // ~3,5 km
        FoundItem lejos = item(a, ItemType.FOUND, "València", 40.4168, -3.7038, TODAY);  // Madrid
        assertThat(MatchService.sameArea(valencia, cerca)).isTrue();
        assertThat(MatchService.sameArea(valencia, lejos)).isFalse();
    }

    @Test
    void avisaAlDuenoDeCadaCoincidenciaOrdenadasPorDistancia() throws Exception {
        User lucia = user(1);
        User marcos = user(2);
        FoundItem lostKeys = item(lucia, ItemType.LOST, "València", 39.4699, -0.3763, TODAY.minusDays(1));
        FoundItem lejos = item(marcos, ItemType.FOUND, "Paterna", 39.5030, -0.4400, TODAY);
        FoundItem cerca = item(marcos, ItemType.FOUND, "València", 39.4700, -0.3770, TODAY);
        FoundItem otraCiudad = item(marcos, ItemType.FOUND, "Sevilla", 37.38, -5.98, TODAY);

        when(itemRepository.findByTypeAndCategoryAndStatusAndOwnerIdNot(
                ItemType.FOUND, ItemCategory.KEYS, ItemStatus.AVAILABLE, 1L))
                .thenReturn(List.of(lejos, cerca, otraCiudad));

        // Una publicación nueva de Marcos (encontrado) coincide con la de Lucía (perdido)
        assertThat(matchService.findMatches(lostKeys)).containsExactly(cerca, lejos);

        int count = matchService.notifyMatches(lostKeys);
        assertThat(count).isEqualTo(2);
        ArgumentCaptor<Notification> captor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository, times(2)).save(captor.capture());
        assertThat(captor.getAllValues()).allSatisfy(n -> {
            assertThat(n.getUser()).isSameAs(marcos);
            assertThat(n.getItem()).isSameAs(lostKeys);
            assertThat(n.getType()).isEqualTo(NotificationType.MATCH);
        });
    }
}
