package com.cineseat.auth.model;import jakarta.persistence.*;import java.time.Instant;
@Entity @Table(name="app_users") public class AppUser{
@Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
@Column(nullable=false) public String name;
@Column(nullable=false,unique=true) public String email;
@Column(unique=true) public String mobile;
@Column(nullable=false) public String passwordHash;
@Column(nullable=false) public String role="CUSTOMER";
public boolean emailVerified; public Instant createdAt=Instant.now();
}
