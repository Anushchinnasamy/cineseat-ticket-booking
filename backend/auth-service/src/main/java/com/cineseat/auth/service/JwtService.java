package com.cineseat.auth.service;import com.cineseat.auth.model.AppUser;import io.jsonwebtoken.Jwts;import io.jsonwebtoken.security.Keys;import org.springframework.beans.factory.annotation.Value;import org.springframework.stereotype.Service;
import javax.crypto.SecretKey;import java.nio.charset.StandardCharsets;import java.time.Instant;import java.util.Date;
@Service public class JwtService{
private final SecretKey key;private final long minutes;
public JwtService(@Value("${cineseat.jwt.secret}")String secret,@Value("${cineseat.jwt.access-minutes}")long minutes){this.key=Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));this.minutes=minutes;}
public String accessToken(AppUser u){Instant now=Instant.now();return Jwts.builder().subject(String.valueOf(u.id)).claim("email",u.email).claim("role",u.role).issuedAt(Date.from(now)).expiration(Date.from(now.plusSeconds(minutes*60))).signWith(key).compact();}
}
