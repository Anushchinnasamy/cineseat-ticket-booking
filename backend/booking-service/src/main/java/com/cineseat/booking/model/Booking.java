package com.cineseat.booking.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "bookings")
public class Booking {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(nullable = false, unique = true)
    public String bookingCode;

    @Column(nullable = false, unique = true)
    public String idempotencyKey;

    @Column(nullable = false)
    public String showId;

    public String movieTitle;
    public String theatreName;
    public String showTime;
    public String format;
    public String dateLabel;

    @Column(nullable = false)
    public String holder;

    @Column(nullable = false)
    public String seatsCsv;

    @Column(length = 1000)
    public String foodSummary;

    public int seatTotal;
    public int foodTotal;
    public int discount;
    public int convenienceFee;
    public int grandTotal;

    public String couponCode;
    public String paymentMethod;

    @Column(nullable = false)
    public String status; // CONFIRMED or CANCELLED

    public Instant createdAt = Instant.now();

    public Booking() {}
}
