package com.cineseat.partner.model;

import jakarta.persistence.*;

@Entity
@Table(name = "partner_theatres")
public class PartnerTheatre {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(nullable = false)
    public String name;
    public String city;
    public String area;
    public int screens;
    public int seatsPerScreen;
    public String status = "ACTIVE";

    public PartnerTheatre() {}

    public PartnerTheatre(String name, String city, String area, int screens, int seatsPerScreen) {
        this.name = name;
        this.city = city;
        this.area = area;
        this.screens = screens;
        this.seatsPerScreen = seatsPerScreen;
        this.status = "ACTIVE";
    }
}
