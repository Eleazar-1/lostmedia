package com.lostmedia.repository;

import com.lostmedia.domain.Conversation;
import com.lostmedia.domain.FoundItem;
import com.lostmedia.domain.User;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ConversationRepository extends JpaRepository<Conversation, Long> {

    Optional<Conversation> findByItemAndStarter(FoundItem item, User starter);

    @EntityGraph(attributePaths = {"item", "starter", "owner"})
    Optional<Conversation> findWithParticipantsById(Long id);

    @EntityGraph(attributePaths = {"item", "starter", "owner"})
    @Query("""
            select c from Conversation c
            where c.starter = :user or c.owner = :user
            order by c.updatedAt desc
            """)
    List<Conversation> findAllForUser(@Param("user") User user);
}
