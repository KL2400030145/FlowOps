package com.flowops.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;

@Service
public class AuthService {
    private final UserAccountRepository users;
    private final RevokedTokenRepository revokedTokens;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserAccountRepository users, RevokedTokenRepository revokedTokens,
                       PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.users = users;
        this.revokedTokens = revokedTokens;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = normalize(request.email());
        if (users.existsByEmailIgnoreCase(email)) throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists");
        UserAccount user = new UserAccount();
        user.setEmail(email);
        user.setDisplayName(request.displayName().trim());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(Role.VIEWER);
        users.save(user);
        return response(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        UserAccount user = users.findByEmailIgnoreCase(normalize(request.email()))
                .filter(UserAccount::isActive)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }
        return response(user);
    }

    @Transactional
    public void logout(String bearerToken) {
        try {
            var claims = jwtService.parse(bearerToken);
            if (claims.getId() != null && !revokedTokens.existsByTokenId(claims.getId())) {
                revokedTokens.save(new RevokedToken(claims.getId(), claims.getExpiration().toInstant()));
            }
        } catch (RuntimeException ignored) {
            // Logout remains idempotent and never returns token parsing details.
        }
    }

    public UserAccount currentUser(String email) {
        return users.findByEmailIgnoreCase(email).filter(UserAccount::isActive)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Account is unavailable"));
    }

    public void updateProfile(UserAccount user, ProfileRequest request) {
        user.setDisplayName(request.displayName().trim());
        users.save(user);
    }

    private AuthResponse response(UserAccount user) {
        JwtService.IssuedToken token = jwtService.issue(user);
        return new AuthResponse(token.value(), "Bearer", token.expiresIn(), userView(user));
    }

    public static UserView userView(UserAccount user) {
        return new UserView(user.getId(), user.getEmail(), user.getDisplayName(), user.getRole(), user.isActive(), user.getCreatedAt());
    }
    private String normalize(String email) { return email.trim().toLowerCase(Locale.ROOT); }

    public record RegisterRequest(@NotBlank @Email @Size(max=254) String email,
                                  @NotBlank @Size(min=2,max=120) String displayName,
                                  @NotBlank @Size(min=12,max=128) String password) {}
    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {}
    public record ProfileRequest(@NotBlank @Size(min=2,max=120) String displayName) {}
    public record AuthResponse(String accessToken, String tokenType, long expiresIn, UserView user) {}
    public record UserView(Long id, String email, String displayName, Role role, boolean active, Instant createdAt) {}
}
