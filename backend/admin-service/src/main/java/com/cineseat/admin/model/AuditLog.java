package com.cineseat.admin.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "admin_audit_logs")
public class AuditLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    public String actor;
    public String action;
    public String details;
    public Instant createdAt = Instant.now();

    public AuditLog() {}

    public AuditLog(String actor, String action, String details) {
        this.actor = actor;
        this.action = action;
        this.details = details;
        this.createdAt = Instant.now();
    }
}
