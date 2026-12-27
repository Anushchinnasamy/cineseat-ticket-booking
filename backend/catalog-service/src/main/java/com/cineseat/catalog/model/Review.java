package com.cineseat.catalog.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "movie_reviews")
public class Review {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    public Long movieId;
    public String author;
    public int rating;
    @Column(length = 1000)
    public String text;
    public Instant createdAt = Instant.now();

    public Review() {}

    public Review(Long movieId, String author, int rating, String text) {
        this.movieId = movieId;
        this.author = author;
        this.rating = rating;
        this.text = text;
        this.createdAt = Instant.now();
    }
}
