package com.cineseat.booking.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "outbox_events")
public class OutboxEvent {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(nullable = false)
    public String topic; // e.g. booking-events

    @Column(nullable = false)
    public String eventType; // BOOKING_CONFIRMED / BOOKING_CANCELLED / ADMIN_REFUND

    @Column(nullable = false)
    public String aggregateId; // bookingCode

    @Column(length = 2000)
    public String payload;

    @Column(nullable = false)
    public String status = "PENDING"; // PENDING / PUBLISHED

    public Instant createdAt = Instant.now();

    public OutboxEvent() {}

    public OutboxEvent(String topic, String eventType, String aggregateId, String payload) {
        this.topic = topic;
        this.eventType = eventType;
        this.aggregateId = aggregateId;
        this.payload = payload;
        this.status = "PENDING";
        this.createdAt = Instant.now();
    }
}
