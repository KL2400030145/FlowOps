package com.flowops.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService auth;
    public AuthController(AuthService auth) { this.auth = auth; }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthService.AuthResponse register(@Valid @RequestBody AuthService.RegisterRequest request) {
        return auth.register(request);
    }
    @PostMapping("/login")
    public AuthService.AuthResponse login(@Valid @RequestBody AuthService.LoginRequest request) {
        return auth.login(request);
    }
    @GetMapping("/me")
    public AuthService.UserView me(Authentication authentication) {
        return AuthService.userView(auth.currentUser(authentication.getName()));
    }
    @PatchMapping("/profile")
    public AuthService.UserView profile(Authentication authentication, @Valid @RequestBody AuthService.ProfileRequest request) {
        UserAccount user = auth.currentUser(authentication.getName());
        auth.updateProfile(user, request);
        return AuthService.userView(user);
    }
    @PostMapping("/logout")
    public Map<String, String> logout(HttpServletRequest request) {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) auth.logout(header.substring(7));
        return Map.of("message", "Signed out");
    }
    @PostMapping("/forgot-password")
    public Map<String, String> forgotPassword() {
        return Map.of("message", "Password reset is unavailable because email delivery is not configured. No reset email was sent.");
    }
}
