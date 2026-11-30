package com.lostmedia.repository;

import com.lostmedia.domain.Conversation;
import com.lostmedia.domain.Message;
import com.lostmedia.domain.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;

public interface MessageRepository extends JpaRepository<Message, Long> {

    List<Message> findByConversationOrderByCreatedAtAsc(Conversation conversation);

    Message findTopByConversationOrderByCreatedAtDesc(Conversation conversation);

    @Query("""
            select count(m) from Message m
            where m.conversation = :conversation
              and m.sender <> :user
              and m.readAt is null
            """)
    long countUnread(@Param("conversation") Conversation conversation, @Param("user") User user);

    @Query("""
            select count(m) from Message m
            where (m.conversation.starter = :user or m.conversation.owner = :user)
              and m.sender <> :user
              and m.readAt is null
            """)
    long countAllUnreadForUser(@Param("user") User user);

    @Modifying
    @Query("""
            update Message m set m.readAt = :now
            where m.conversation = :conversation
              and m.sender <> :user
              and m.readAt is null
            """)
    int markConversationRead(@Param("conversation") Conversation conversation,
                             @Param("user") User user,
                             @Param("now") Instant now);
}
