package com.lostmedia.mapper;

import com.lostmedia.domain.User;
import com.lostmedia.dto.user.CurrentUserResponse;
import com.lostmedia.dto.user.PublicUserResponse;
import com.lostmedia.storage.FileUrlResolver;
import org.springframework.stereotype.Component;

@Component
public class UserMapper {

    private final FileUrlResolver urlResolver;

    public UserMapper(FileUrlResolver urlResolver) {
        this.urlResolver = urlResolver;
    }

    public CurrentUserResponse toCurrentUser(User user) {
        return new CurrentUserResponse(
                user.getId(),
                user.getUsername(),
                user.getDisplayName(),
                user.getEmail(),
                user.getBio(),
                urlResolver.url(user.getAvatarFilename()),
                user.getCreatedAt());
    }

    public PublicUserResponse toPublicUser(User user, long publishedCount, long recoveredCount) {
        return new PublicUserResponse(
                user.getId(),
                user.getUsername(),
                user.getDisplayName(),
                user.getBio(),
                urlResolver.url(user.getAvatarFilename()),
                user.getCreatedAt(),
                publishedCount,
                recoveredCount);
    }
}
