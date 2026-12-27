package com.cineseat.booking.controller;

import com.cineseat.booking.model.Booking;
import com.cineseat.booking.model.OutboxEvent;
import com.cineseat.booking.model.SeatLock;
import com.cineseat.booking.repository.BookingRepository;
import com.cineseat.booking.repository.OutboxEventRepository;
import com.cineseat.booking.repository.SeatLockRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;

@RestController
@RequestMapping("/api/booking")
@CrossOrigin
public class CheckoutController {
    private static final int CONVENIENCE_FEE = 30;
    private final BookingRepository bookings;
    private final SeatLockRepository seatLocks;
    private final OutboxEventRepository outbox;
    private final SecureRandom random = new SecureRandom();

    public CheckoutController(BookingRepository bookings, SeatLockRepository seatLocks, OutboxEventRepository outbox) {
        this.bookings = bookings;
        this.seatLocks = seatLocks;
        this.outbox = outbox;
    }

    @GetMapping("/food")
    public List<Map<String, Object>> foodMenu() {
        return List.of(
            Map.of("id", "popcorn-reg", "name", "Salted Popcorn (Regular)", "category", "Popcorn", "price", 190, "desc", "Freshly popped golden kernels with classic sea salt"),
            Map.of("id", "popcorn-caramel", "name", "Caramel Cheese Mix", "category", "Popcorn", "price", 280, "desc", "Sweet caramel meets rich cheddar crunch"),
            Map.of("id", "combo-couple", "name", "Couple Combo", "category", "Combos", "price", 490, "desc", "1 Large Popcorn + 2 Cold Drinks (500ml)"),
            Map.of("id", "nachos", "name", "Loaded Nachos", "category", "Snacks", "price", 240, "desc", "Crispy tortilla chips with warm cheese & salsa"),
            Map.of("id", "pepsi", "name", "Chilled Cola (500ml)", "category", "Drinks", "price", 130, "desc", "Ice-cold fountain beverage"),
            Map.of("id", "coffee", "name", "Iced Mocha", "category", "Drinks", "price", 180, "desc", "Smooth espresso blended with dark chocolate")
        );
    }

    @PostMapping("/coupons/validate")
    public ResponseEntity<Map<String, Object>> validateCoupon(@RequestBody Map<String, Object> body) {
        String code = String.valueOf(body.getOrDefault("code", "")).trim().toUpperCase();
        int seatTotal = toInt(body.get("seatTotal"));
        int foodTotal = toInt(body.get("foodTotal"));
        int discount = computeDiscount(code, seatTotal, foodTotal);
        if (discount <= 0) {
            return ResponseEntity.badRequest().body(Map.of("valid", false, "message", "Invalid coupon code or minimum order not met."));
        }
        return ResponseEntity.ok(Map.of("valid", true, "code", code, "discount", discount, "message", "Coupon " + code + " applied! Saved ₹" + discount + "."));
    }

    @PostMapping("/checkout")
    @Transactional
    public ResponseEntity<Map<String, Object>> checkout(@RequestBody Map<String, Object> body) {
        String idempotencyKey = String.valueOf(body.getOrDefault("idempotencyKey", "")).trim();
        String showId = String.valueOf(body.getOrDefault("showId", "")).trim();
        String holder = String.valueOf(body.getOrDefault("holder", "")).trim();
        Object rawSeats = body.get("seats");

        if (idempotencyKey.isEmpty() || showId.isEmpty() || holder.isEmpty() || !(rawSeats instanceof List<?> seatList) || seatList.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Missing required booking details."));
        }

        // Idempotency guard: return existing booking on duplicate submit/retry
        Optional<Booking> existing = bookings.findByIdempotencyKey(idempotencyKey);
        if (existing.isPresent()) {
            return ResponseEntity.ok(toResponse(existing.get(), true));
        }

        List<String> seats = seatList.stream().map(String::valueOf).toList();
        Instant now = Instant.now();

        // Concurrency guard: ensure none of the seats were booked or locked by someone else
        for (String seatId : seats) {
            Optional<SeatLock> slOpt = seatLocks.findByShowIdAndSeatId(showId, seatId);
            if (slOpt.isPresent()) {
                SeatLock sl = slOpt.get();
                boolean takenByOther = ("BOOKED".equalsIgnoreCase(sl.status) || sl.expiresAt.isAfter(now))
                    && !holder.equals(sl.holder);
                if (takenByOther) {
                    return ResponseEntity.status(HttpStatus.CONFLICT).body(
                        Map.of("message", "Seat " + seatId + " is no longer available. Please pick again.")
                    );
                }
            }
        }

        int seatTotal = Math.max(0, toInt(body.get("seatTotal")));
        int foodTotal = Math.max(0, toInt(body.get("foodTotal")));
        String couponCode = String.valueOf(body.getOrDefault("couponCode", "")).trim().toUpperCase();
        int discount = computeDiscount(couponCode, seatTotal, foodTotal);
        int grandTotal = Math.max(0, seatTotal + foodTotal - discount + CONVENIENCE_FEE);

        // Permanently mark seats as BOOKED
        Instant farFuture = now.plus(3650, ChronoUnit.DAYS);
        for (String seatId : seats) {
            Optional<SeatLock> slOpt = seatLocks.findByShowIdAndSeatId(showId, seatId);
            if (slOpt.isPresent()) {
                SeatLock sl = slOpt.get();
                sl.holder = holder;
                sl.status = "BOOKED";
                sl.expiresAt = farFuture;
                seatLocks.save(sl);
            } else {
                seatLocks.save(new SeatLock(showId, seatId, holder, "BOOKED", farFuture));
            }
        }

        Booking b = new Booking();
        b.bookingCode = "CS-" + (100000 + random.nextInt(900000));
        b.idempotencyKey = idempotencyKey;
        b.showId = showId;
        b.movieTitle = String.valueOf(body.getOrDefault("movieTitle", "Movie"));
        b.theatreName = String.valueOf(body.getOrDefault("theatreName", "Theatre"));
        b.showTime = String.valueOf(body.getOrDefault("showTime", ""));
        b.format = String.valueOf(body.getOrDefault("format", "2D"));
        b.dateLabel = String.valueOf(body.getOrDefault("dateLabel", ""));
        b.holder = holder;
        b.seatsCsv = String.join(", ", seats);
        b.foodSummary = String.valueOf(body.getOrDefault("foodSummary", ""));
        b.seatTotal = seatTotal;
        b.foodTotal = foodTotal;
        b.discount = discount;
        b.convenienceFee = CONVENIENCE_FEE;
        b.grandTotal = grandTotal;
        b.couponCode = discount > 0 ? couponCode : "";
        b.paymentMethod = String.valueOf(body.getOrDefault("paymentMethod", "UPI"));
        b.status = "CONFIRMED";

        Booking saved = bookings.save(b);
        outbox.save(new OutboxEvent(
            "booking-events",
            "BOOKING_CONFIRMED",
            saved.bookingCode,
            "movie=" + saved.movieTitle + ";seats=" + saved.seatsCsv + ";amount=" + saved.grandTotal + ";holder=" + saved.holder
        ));
        return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(saved, false));
    }

    @GetMapping("/bookings")
    public List<Booking> myBookings(@RequestParam String holder) {
        return bookings.findByHolderOrderByCreatedAtDesc(holder);
    }

    @GetMapping("/bookings/all")
    public List<Booking> allBookings() {
        return bookings.findAll().stream()
            .sorted(Comparator.comparing((Booking b) -> b.createdAt).reversed())
            .toList();
    }

    @PostMapping("/bookings/{bookingCode}/admin-refund")
    @Transactional
    public ResponseEntity<Map<String, Object>> adminRefund(@PathVariable String bookingCode) {
        Optional<Booking> opt = bookings.findByBookingCode(bookingCode);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Booking not found."));
        }
        Booking b = opt.get();
        if ("CANCELLED".equalsIgnoreCase(b.status)) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", "Already refunded."));
        }
        b.status = "CANCELLED";
        bookings.save(b);
        outbox.save(new OutboxEvent(
            "booking-events",
            "ADMIN_REFUND",
            b.bookingCode,
            "refundAmount=" + b.grandTotal + ";seats=" + b.seatsCsv
        ));
        for (String seat : b.seatsCsv.split(",")) {
            String seatId = seat.trim();
            if (!seatId.isEmpty()) {
                seatLocks.findByShowIdAndSeatId(b.showId, seatId).ifPresent(seatLocks::delete);
            }
        }
        Map<String, Object> res = toResponse(b, false);
        res.put("refundAmount", b.grandTotal);
        res.put("message", "Admin override refund of ₹" + b.grandTotal + " processed for " + b.bookingCode + ".");
        return ResponseEntity.ok(res);
    }

    @PostMapping("/bookings/{bookingCode}/cancel")
    @Transactional
    public ResponseEntity<Map<String, Object>> cancelBooking(@PathVariable String bookingCode) {
        Optional<Booking> opt = bookings.findByBookingCode(bookingCode);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Booking not found."));
        }
        Booking b = opt.get();
        if ("CANCELLED".equalsIgnoreCase(b.status)) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", "This booking is already cancelled."));
        }

        double hoursLeft = hoursUntilShow(b.dateLabel, b.showTime);
        if (hoursLeft < 6.0) {
            return ResponseEntity.badRequest().body(Map.of(
                "message", "Cancellation is not allowed within 6 hours of showtime.",
                "hoursLeft", Math.round(hoursLeft * 10.0) / 10.0,
                "refundPercent", 0
            ));
        }

        int refundPercent = hoursLeft < 8.0 ? 50 : hoursLeft < 24.0 ? 75 : 100;
        int refundableBase = Math.max(0, b.grandTotal - b.convenienceFee);
        int refundAmount = (int) Math.round(refundableBase * (refundPercent / 100.0));

        b.status = "CANCELLED";
        bookings.save(b);

        // Free booked seats so other users can book them
        for (String seat : b.seatsCsv.split(",")) {
            String seatId = seat.trim();
            if (seatId.isEmpty()) continue;
            seatLocks.findByShowIdAndSeatId(b.showId, seatId).ifPresent(seatLocks::delete);
        }

        Map<String, Object> res = toResponse(b, false);
        res.put("refundPercent", refundPercent);
        res.put("refundAmount", refundAmount);
        res.put("hoursLeft", Math.round(hoursLeft * 10.0) / 10.0);
        res.put("message", "Booking cancelled (" + refundPercent + "% refund). ₹" + refundAmount + " will be refunded.");
        return ResponseEntity.ok(res);
    }

    @GetMapping("/system/health")
    public Map<String, Object> systemHealth() {
        Instant now = Instant.now();
        long activeLocks = seatLocks.findAll().stream()
            .filter(sl -> "LOCKED".equalsIgnoreCase(sl.status) && sl.expiresAt.isAfter(now))
            .count();
        long bookedSeats = seatLocks.findAll().stream()
            .filter(sl -> "BOOKED".equalsIgnoreCase(sl.status))
            .count();
        return Map.of(
            "service", "booking-service",
            "status", "UP",
            "totalBookings", bookings.count(),
            "activeLocks", activeLocks,
            "bookedSeats", bookedSeats,
            "pendingOutboxEvents", outbox.countByStatus("PENDING"),
            "recentOutbox", outbox.findTop20ByOrderByCreatedAtDesc(),
            "rateLimitActive", true,
            "maxRequestsPerMinute", 120
        );
    }

    private double hoursUntilShow(String dateLabel, String showTime) {
        try {
            // dateLabel example: "28 Dec", showTime example: "07:15 PM"
            int year = java.time.LocalDate.now().getYear();
            java.time.format.DateTimeFormatter df = new java.time.format.DateTimeFormatterBuilder()
                .parseCaseInsensitive()
                .appendPattern("d MMM yyyy h:mm a")
                .toFormatter(Locale.ENGLISH);
            java.time.LocalDateTime showDt = java.time.LocalDateTime.parse(dateLabel.trim() + " " + year + " " + showTime.trim(), df);
            long mins = java.time.Duration.between(java.time.LocalDateTime.now(), showDt).toMinutes();
            return mins / 60.0;
        } catch (Exception e) {
            return 24.0; // default safe fallback for unparseable event labels
        }
    }

    private int computeDiscount(String code, int seatTotal, int foodTotal) {
        int subtotal = seatTotal + foodTotal;
        return switch (code) {
            case "CINE150" -> subtotal >= 300 ? 150 : 0;
            case "WEEKEND20" -> subtotal > 0 ? Math.min(200, (int) Math.round(subtotal * 0.20)) : 0;
            case "POPCORN" -> foodTotal >= 150 ? 100 : 0;
            default -> 0;
        };
    }

    private int toInt(Object v) {
        try {
            return Integer.parseInt(String.valueOf(v));
        } catch (Exception e) {
            return 0;
        }
    }

    private Map<String, Object> toResponse(Booking b, boolean duplicate) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("bookingCode", b.bookingCode);
        m.put("status", b.status);
        m.put("movieTitle", b.movieTitle);
        m.put("theatreName", b.theatreName);
        m.put("showTime", b.showTime);
        m.put("format", b.format);
        m.put("dateLabel", b.dateLabel);
        m.put("seats", b.seatsCsv);
        m.put("foodSummary", b.foodSummary);
        m.put("seatTotal", b.seatTotal);
        m.put("foodTotal", b.foodTotal);
        m.put("discount", b.discount);
        m.put("convenienceFee", b.convenienceFee);
        m.put("grandTotal", b.grandTotal);
        m.put("paymentMethod", b.paymentMethod);
        m.put("idempotentReplay", duplicate);
        return m;
    }
}
