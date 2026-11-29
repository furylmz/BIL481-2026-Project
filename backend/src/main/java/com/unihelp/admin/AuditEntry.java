package com.unihelp.admin;
import jakarta.persistence.*;
import java.time.Instant;
/** FR-29: retain action metadata, never contact information or post/message content. */
@Entity
@Table(name = "audit_log")
public class AuditEntry {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private Long actorId;
    @Column(nullable = false) private String action;
    @Column(nullable = false) private String targetType;
    @Column(nullable = false) private Long targetId;
    @Column(nullable = false) private Instant createdAt;
    protected AuditEntry() { }
    public AuditEntry(Long actorId, String action, String targetType, Long targetId) {
        this.actorId = actorId; this.action = action; this.targetType = targetType;
        this.targetId = targetId; this.createdAt = Instant.now();
    }
    public Long getId() { return id; }
    public Long getActorId() { return actorId; }
    public String getAction() { return action; }
    public String getTargetType() { return targetType; }
    public Long getTargetId() { return targetId; }
    public Instant getCreatedAt() { return createdAt; }
}
