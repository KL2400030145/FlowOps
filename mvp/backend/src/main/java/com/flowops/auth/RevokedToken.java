package com.flowops.auth;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "revoked_tokens")
public class RevokedToken {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "token_id", nullable = false, unique = true, length = 64)
    private String tokenId;
    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;
    @Column(name = "revoked_at", nullable = false)
    private Instant revokedAt = Instant.now();

    protected RevokedToken() {}
    public RevokedToken(String tokenId, Instant expiresAt) { this.tokenId = tokenId; this.expiresAt = expiresAt; }
    public String getTokenId() { return tokenId; }
    public Instant getExpiresAt() { return expiresAt; }
}
