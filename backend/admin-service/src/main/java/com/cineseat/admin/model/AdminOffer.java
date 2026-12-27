package com.cineseat.admin.model;

import jakarta.persistence.*;

@Entity
@Table(name = "admin_offers")
public class AdminOffer {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(nullable = false, unique = true)
    public String code;
    public String title;
    public String rule;
    public boolean active = true;

    public AdminOffer() {}

    public AdminOffer(String code, String title, String rule, boolean active) {
        this.code = code;
        this.title = title;
        this.rule = rule;
        this.active = active;
    }
}
