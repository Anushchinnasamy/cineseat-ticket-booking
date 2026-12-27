package com.cineseat.partner.model;

import jakarta.persistence.*;

@Entity
@Table(name = "partner_shows")
public class PartnerShow {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    public Long theatreId;
    public String theatreName;
    public String movieTitle;
    public String format;
    public String showDate;
    public String showTime;
    public int price;
    public int bookedSeats;
    public int totalSeats;

    public PartnerShow() {}

    public PartnerShow(Long theatreId, String theatreName, String movieTitle, String format, String showDate, String showTime, int price, int bookedSeats, int totalSeats) {
        this.theatreId = theatreId;
        this.theatreName = theatreName;
        this.movieTitle = movieTitle;
        this.format = format;
        this.showDate = showDate;
        this.showTime = showTime;
        this.price = price;
        this.bookedSeats = bookedSeats;
        this.totalSeats = totalSeats;
    }
}
