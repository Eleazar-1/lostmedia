package com.lostmedia.domain;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "notifications")
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private NotificationType type;

    /** Publicación nueva que ha provocado el aviso. */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "item_id", nullable = false)
    private FoundItem item;

    /** Publicación del usuario con la que coincide. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "related_item_id")
    private FoundItem relatedItem;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "read_at")
    private Instant readAt;

    @PrePersist
    void onCreate() {
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }

    public User getUser() { return user; }

    public void setUser(User user) { this.user = user; }

    public NotificationType getType() { return type; }

    public void setType(NotificationType type) { this.type = type; }

    public FoundItem getItem() { return item; }

    public void setItem(FoundItem item) { this.item = item; }

    public FoundItem getRelatedItem() { return relatedItem; }

    public void setRelatedItem(FoundItem relatedItem) { this.relatedItem = relatedItem; }

    public Instant getCreatedAt() { return createdAt; }

    public Instant getReadAt() { return readAt; }

    public void setReadAt(Instant readAt) { this.readAt = readAt; }

    public boolean isRead() { return readAt != null; }
}
