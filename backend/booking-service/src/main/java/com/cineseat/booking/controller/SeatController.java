package com.cineseat.booking.controller;

import com.cineseat.booking.model.SeatLock;
import com.cineseat.booking.repository.SeatLockRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/booking/shows")
@CrossOrigin
public class SeatController {
    private static final long LOCK_SECONDS = 300; // 5 minutes
    private final SeatLockRepository seatLocks;

    public SeatController(SeatLockRepository seatLocks) {
        this.seatLocks = seatLocks;
    }

    @GetMapping("/{showId}/seats")
    public Map<String, Object> getSeats(
        @PathVariable String showId,
        @RequestParam(defaultValue = "") String holder
    ) {
        Instant now = Instant.now();
        List<String> booked = new ArrayList<>();
        List<String> locked = new ArrayList<>();
        List<String> mine = new ArrayList<>();

        for (SeatLock sl : seatLocks.findByShowId(showId)) {
            if ("BOOKED".equalsIgnoreCase(sl.status)) {
                booked.add(sl.seatId);
            } else if (sl.expiresAt.isAfter(now)) {
                if (!holder.isEmpty() && holder.equals(sl.holder)) {
                    mine.add(sl.seatId);
                } else {
                    locked.add(sl.seatId);
                }
            }
        }
        return Map.of("booked", booked, "locked", locked, "mine", mine);
    }

    @PostMapping("/{showId}/seats/lock")
    @Transactional
    public ResponseEntity<Map<String, Object>> lockSeats(
        @PathVariable String showId,
        @RequestBody Map<String, Object> body
    ) {
        String holder = String.valueOf(body.getOrDefault("holder", "")).trim();
        Object rawSeats = body.get("seats");
        if (holder.isEmpty() || !(rawSeats instanceof List<?> list) || list.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Please select at least one seat."));
        }

        Instant now = Instant.now();
        Instant expires = now.plusSeconds(LOCK_SECONDS);
        List<String> requested = list.stream().map(String::valueOf).toList();

        List<String> conflicts = new ArrayList<>();
        for (String seatId : requested) {
            Optional<SeatLock> existing = seatLocks.findByShowIdAndSeatId(showId, seatId);
            if (existing.isPresent()) {
                SeatLock sl = existing.get();
                boolean stillLocked = "BOOKED".equalsIgnoreCase(sl.status) || sl.expiresAt.isAfter(now);
                if (stillLocked && !holder.equals(sl.holder)) {
                    conflicts.add(seatId);
                }
            }
        }

        if (!conflicts.isEmpty()) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(
                Map.of(
                    "message", "Seats already taken: " + String.join(", ", conflicts),
                    "conflicts", conflicts
                )
            );
        }

        seatLocks.deleteByShowIdAndHolderAndStatus(showId, holder, "LOCKED");

        for (String seatId : requested) {
            Optional<SeatLock> existing = seatLocks.findByShowIdAndSeatId(showId, seatId);
            if (existing.isPresent()) {
                SeatLock sl = existing.get();
                sl.holder = holder;
                sl.status = "LOCKED";
                sl.expiresAt = expires;
                seatLocks.save(sl);
            } else {
                seatLocks.save(new SeatLock(showId, seatId, holder, "LOCKED", expires));
            }
        }

        return ResponseEntity.ok(Map.of(
            "message", "Seats locked for 5 minutes.",
            "seats", requested,
            "expiresAt", expires.toString(),
            "lockSeconds", LOCK_SECONDS
        ));
    }

    @DeleteMapping("/{showId}/seats/lock")
    @Transactional
    public Map<String, String> releaseSeats(
        @PathVariable String showId,
        @RequestParam String holder
    ) {
        seatLocks.deleteByShowIdAndHolderAndStatus(showId, holder, "LOCKED");
        return Map.of("message", "Locks released.");
    }

    @GetMapping("/occupancy")
    public Map<String, Map<String, Object>> occupancy(@RequestParam String showIds) {
        int capacity = 120; // 10 rows x 12 columns
        Instant now = Instant.now();
        Map<String, Map<String, Object>> out = new LinkedHashMap<>();
        for (String raw : showIds.split(",")) {
            String showId = raw.trim();
            if (showId.isEmpty()) continue;
            long occupied = seatLocks.findByShowId(showId).stream()
                .filter(sl -> "BOOKED".equalsIgnoreCase(sl.status) || sl.expiresAt.isAfter(now))
                .count();
            String status = occupied >= capacity ? "SOLD_OUT" : occupied >= 72 ? "FILLING_FAST" : "AVAILABLE";
            out.put(showId, Map.of("occupied", occupied, "capacity", capacity, "status", status));
        }
        return out;
    }
}
