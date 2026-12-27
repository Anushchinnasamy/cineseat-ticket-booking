package com.cineseat.booking.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(
    name = "seat_locks",
    uniqueConstraints = @UniqueConstraint(columnNames = {"showId", "seatId"})
)
public class SeatLock {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(nullable = false)
    public String showId;

    @Column(nullable = false)
    public String seatId;

    @Column(nullable = false)
    public String holder;

    @Column(nullable = false)
    public String status; // LOCKED or BOOKED

    @Column(nullable = false)
    public Instant expiresAt;

    public SeatLock() {}

    public SeatLock(String showId, String seatId, String holder, String status, Instant expiresAt) {
        this.showId = showId;
        this.seatId = seatId;
        this.holder = holder;
        this.status = status;
        this.expiresAt = expiresAt;
    }
}
