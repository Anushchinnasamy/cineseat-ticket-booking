package com.cineseat.admin.controller;

import com.cineseat.admin.model.AdminOffer;
import com.cineseat.admin.model.AuditLog;
import com.cineseat.admin.repository.AdminOfferRepository;
import com.cineseat.admin.repository.AuditLogRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;

import java.util.*;

@RestController
@RequestMapping("/api/admin")
@CrossOrigin
public class AdminController {
    private final AdminOfferRepository offers;
    private final AuditLogRepository audit;
    private final RestClient http;
    private final String authUrl;
    private final String bookingUrl;

    public AdminController(
        AdminOfferRepository offers,
        AuditLogRepository audit,
        @Value("${cineseat.services.auth-url}") String authUrl,
        @Value("${cineseat.services.booking-url}") String bookingUrl
    ) {
        this.offers = offers;
        this.audit = audit;
        this.authUrl = authUrl;
        this.bookingUrl = bookingUrl;
        this.http = RestClient.create();
        seedOffers();
    }

    private void seedOffers() {
        if (offers.count() == 0) {
            offers.save(new AdminOffer("CINE150", "Flat ₹150 off", "Min order ₹300", true));
            offers.save(new AdminOffer("WEEKEND20", "20% cashback", "Max discount ₹200", true));
            offers.save(new AdminOffer("POPCORN", "₹100 off F&B", "Min food ₹150", true));
        }
    }

    @GetMapping("/users")
    public Object listUsers() {
        try {
            return http.get().uri(authUrl + "/api/auth/users").retrieve().body(List.class);
        } catch (Exception e) {
            return List.of();
        }
    }

    @GetMapping("/bookings")
    public Object listBookings() {
        try {
            return http.get().uri(bookingUrl + "/api/booking/bookings/all").retrieve().body(List.class);
        } catch (Exception e) {
            return List.of();
        }
    }

    @PostMapping("/bookings/{bookingCode}/refund")
    public ResponseEntity<?> forceRefund(@PathVariable String bookingCode, @RequestParam(defaultValue = "admin@cineseat.in") String actor) {
        try {
            Map<?, ?> res = http.post()
                .uri(bookingUrl + "/api/booking/bookings/" + bookingCode + "/admin-refund")
                .retrieve()
                .body(Map.class);
            audit.save(new AuditLog(actor, "FORCE_REFUND", "Processed admin refund for " + bookingCode));
            return ResponseEntity.ok(res);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", "Could not refund " + bookingCode + ": " + e.getMessage()));
        }
    }

    @GetMapping("/offers")
    public List<AdminOffer> listOffers() {
        return offers.findAll();
    }

    @PostMapping("/offers")
    public ResponseEntity<AdminOffer> createOffer(@RequestBody AdminOffer o, @RequestParam(defaultValue = "admin@cineseat.in") String actor) {
        if (o.code == null || o.code.isBlank()) return ResponseEntity.badRequest().build();
        o.code = o.code.trim().toUpperCase();
        if (o.rule == null || o.rule.isBlank()) o.rule = "Custom promo";
        o.active = true;
        AdminOffer saved = offers.save(o);
        audit.save(new AuditLog(actor, "CREATE_OFFER", "Created offer " + saved.code));
        return ResponseEntity.status(201).body(saved);
    }

    @PatchMapping("/offers/{id}/toggle")
    public ResponseEntity<AdminOffer> toggleOffer(@PathVariable Long id, @RequestParam(defaultValue = "admin@cineseat.in") String actor) {
        return offers.findById(id).map(o -> {
            o.active = !o.active;
            AdminOffer saved = offers.save(o);
            audit.save(new AuditLog(actor, "TOGGLE_OFFER", saved.code + " -> " + (saved.active ? "ACTIVE" : "PAUSED")));
            return ResponseEntity.ok(saved);
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @GetMapping("/audit")
    public List<AuditLog> auditLogs() {
        return audit.findTop50ByOrderByCreatedAtDesc();
    }
}
