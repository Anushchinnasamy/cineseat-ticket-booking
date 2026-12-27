package com.cineseat.partner.controller;

import com.cineseat.partner.model.PartnerShow;
import com.cineseat.partner.model.PartnerTheatre;
import com.cineseat.partner.repository.PartnerShowRepository;
import com.cineseat.partner.repository.PartnerTheatreRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/partner")
@CrossOrigin
public class PartnerController {
    private final PartnerTheatreRepository theatres;
    private final PartnerShowRepository shows;

    public PartnerController(PartnerTheatreRepository theatres, PartnerShowRepository shows) {
        this.theatres = theatres;
        this.shows = shows;
        seedIfEmpty();
    }

    private void seedIfEmpty() {
        if (theatres.count() == 0) {
            PartnerTheatre t1 = theatres.save(new PartnerTheatre("Sathyam Cinemas (SPI)", "Chennai", "Royapettah", 6, 120));
            PartnerTheatre t2 = theatres.save(new PartnerTheatre("PVR: Grand Mall", "Chennai", "Velachery", 5, 120));
            PartnerTheatre t3 = theatres.save(new PartnerTheatre("Luxe Cinemas", "Chennai", "Phoenix Marketcity", 8, 120));
            shows.save(new PartnerShow(t1.id, t1.name, "Jailer 2", "Dolby Atmos", "28 Dec 2026", "07:15 PM", 260, 96, 120));
            shows.save(new PartnerShow(t2.id, t2.name, "King", "IMAX", "28 Dec 2026", "04:45 PM", 380, 82, 120));
            shows.save(new PartnerShow(t3.id, t3.name, "Avengers: Doomsday", "4DX", "28 Dec 2026", "10:30 PM", 420, 108, 120));
            shows.save(new PartnerShow(t1.id, t1.name, "Karuppu", "2D", "29 Dec 2026", "01:30 PM", 190, 54, 120));
        }
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() {
        List<PartnerTheatre> tList = theatres.findAll();
        List<PartnerShow> sList = shows.findAll();
        int totalBooked = sList.stream().mapToInt(s -> s.bookedSeats).sum();
        int totalCapacity = sList.stream().mapToInt(s -> s.totalSeats).sum();
        int revenue = sList.stream().mapToInt(s -> s.bookedSeats * s.price).sum();
        int occupancy = totalCapacity == 0 ? 0 : (int) Math.round((totalBooked * 100.0) / totalCapacity);
        return Map.of(
            "theatreCount", tList.size(),
            "showCount", sList.size(),
            "ticketsSold", totalBooked,
            "occupancyPercent", occupancy,
            "totalRevenue", revenue,
            "theatres", tList,
            "shows", sList
        );
    }

    @GetMapping("/theatres")
    public List<PartnerTheatre> listTheatres() {
        return theatres.findAll();
    }

    @PostMapping("/theatres")
    public ResponseEntity<PartnerTheatre> addTheatre(@RequestBody PartnerTheatre t) {
        if (t.name == null || t.name.isBlank()) return ResponseEntity.badRequest().build();
        t.status = "ACTIVE";
        if (t.screens <= 0) t.screens = 4;
        if (t.seatsPerScreen <= 0) t.seatsPerScreen = 120;
        return ResponseEntity.status(201).body(theatres.save(t));
    }

    @DeleteMapping("/theatres/{id}")
    public ResponseEntity<Void> deleteTheatre(@PathVariable Long id) {
        theatres.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/shows")
    public List<PartnerShow> listShows() {
        return shows.findAll();
    }

    @PostMapping("/shows")
    public ResponseEntity<PartnerShow> addShow(@RequestBody PartnerShow s) {
        if (s.movieTitle == null || s.movieTitle.isBlank()) return ResponseEntity.badRequest().build();
        if (s.totalSeats <= 0) s.totalSeats = 120;
        if (s.price <= 0) s.price = 240;
        return ResponseEntity.status(201).body(shows.save(s));
    }

    @DeleteMapping("/shows/{id}")
    public ResponseEntity<Void> deleteShow(@PathVariable Long id) {
        shows.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
