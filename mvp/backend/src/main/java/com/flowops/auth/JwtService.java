package com.flowops.auth;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.JwtException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.util.Base64;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;

@Service
public class JwtService {
    private final SecretKey key;
    private final long expirationSeconds;

    public JwtService(@Value("${flowops.jwt.secret}") String encodedSecret,
                      @Value("${flowops.jwt.expiration-seconds:3600}") long expirationSeconds) {
        byte[] bytes;
        try {
            bytes = Base64.getDecoder().decode(encodedSecret);
        } catch (IllegalArgumentException ex) {
            throw new IllegalStateException("FLOWOPS_JWT_SECRET must be a Base64-encoded key of at least 32 bytes");
        }
        if (bytes.length < 32) throw new IllegalStateException("FLOWOPS_JWT_SECRET must decode to at least 32 bytes");
        if (expirationSeconds < 300 || expirationSeconds > 86400) {
            throw new IllegalStateException("JWT expiration must be between 300 and 86400 seconds");
        }
        this.key = new SecretKeySpec(bytes, "HmacSHA256");
        this.expirationSeconds = expirationSeconds;
    }

    public IssuedToken issue(UserAccount user) {
        Instant now = Instant.now();
        Instant expires = now.plusSeconds(expirationSeconds);
        String id = UUID.randomUUID().toString();
        String token = Jwts.builder().subject(user.getEmail()).id(id)
                .claim("role", user.getRole().name())
                .issuedAt(Date.from(now)).expiration(Date.from(expires))
                .signWith(key).compact();
        return new IssuedToken(token, id, expires, expirationSeconds);
    }

    public Claims parse(String token) throws JwtException {
        return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
    }

    public record IssuedToken(String value, String id, Instant expiresAt, long expiresIn) {}
}
