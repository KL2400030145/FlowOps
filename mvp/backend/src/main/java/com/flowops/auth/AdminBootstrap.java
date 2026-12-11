package com.flowops.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class AdminBootstrap implements CommandLineRunner {
    private final UserAccountRepository users;
    private final PasswordEncoder encoder;
    private final boolean enabled;
    private final String email;
    private final String password;

    public AdminBootstrap(UserAccountRepository users, PasswordEncoder encoder,
                          @Value("${flowops.bootstrap.admin-enabled:false}") boolean enabled,
                          @Value("${flowops.bootstrap.admin-email:}") String email,
                          @Value("${flowops.bootstrap.admin-password:}") String password) {
        this.users = users; this.encoder = encoder; this.enabled = enabled; this.email = email; this.password = password;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!enabled) return;
        if (email.isBlank() || password.length() < 12) {
            throw new IllegalStateException("Admin bootstrap is enabled but FLOWOPS_BOOTSTRAP_ADMIN_EMAIL or a 12+ character FLOWOPS_BOOTSTRAP_ADMIN_PASSWORD is missing");
        }
        if (users.existsByRole(Role.ADMIN)) return;
        UserAccount admin = new UserAccount();
        admin.setEmail(email.trim().toLowerCase(java.util.Locale.ROOT));
        admin.setDisplayName("FlowOps Administrator");
        admin.setPasswordHash(encoder.encode(password));
        admin.setRole(Role.ADMIN);
        users.save(admin);
    }
}
