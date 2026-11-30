package com.lostmedia.service;

import com.lostmedia.domain.FoundItem;
import com.lostmedia.domain.User;
import com.lostmedia.exception.ForbiddenException;
import com.lostmedia.repository.FoundItemRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.lang.reflect.Field;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

/**
 * Verifica el control de acceso: solo el propietario puede gestionar su publicación.
 */
@ExtendWith(MockitoExtension.class)
class FoundItemServicePermissionTest {

    @Mock
    FoundItemRepository itemRepository;

    @InjectMocks
    FoundItemService itemService;

    private User userWithId(long id) throws Exception {
        User user = new User();
        setId(user, id);
        return user;
    }

    private FoundItem itemOwnedBy(User owner, long itemId) throws Exception {
        FoundItem item = new FoundItem();
        item.setOwner(owner);
        setId(item, itemId);
        return item;
    }

    private void setId(Object entity, long id) throws Exception {
        Field field = entity.getClass().getDeclaredField("id");
        field.setAccessible(true);
        field.set(entity, id);
    }

    @Test
    void getOwnedItem_asOwner_returnsItem() throws Exception {
        User owner = userWithId(7L);
        FoundItem item = itemOwnedBy(owner, 100L);
        when(itemRepository.findWithOwnerAndImagesById(100L)).thenReturn(Optional.of(item));

        FoundItem result = itemService.getOwnedItem(7L, 100L);

        assertThat(result).isSameAs(item);
    }

    @Test
    void getOwnedItem_asOtherUser_throwsForbidden() throws Exception {
        User owner = userWithId(7L);
        FoundItem item = itemOwnedBy(owner, 100L);
        when(itemRepository.findWithOwnerAndImagesById(100L)).thenReturn(Optional.of(item));

        assertThatThrownBy(() -> itemService.getOwnedItem(999L, 100L))
                .isInstanceOf(ForbiddenException.class);
    }
}
