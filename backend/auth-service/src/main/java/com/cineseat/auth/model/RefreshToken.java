package com.cineseat.auth.model;import jakarta.persistence.*;import java.time.Instant;
@Entity @Table(name="refresh_tokens") public class RefreshToken{
@Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
@Column(nullable=false) public Long userId;
@Column(nullable=false,unique=true) public String tokenHash;
@Column(nullable=false) public Instant expiresAt; public boolean revoked;
}
