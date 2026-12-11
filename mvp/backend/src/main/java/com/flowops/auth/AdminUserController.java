package com.flowops.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatusCode;
import java.util.List;

@RestController
@RequestMapping("/api/admin/users")
public class AdminUserController {
    private final UserAccountRepository users;
    public AdminUserController(UserAccountRepository users) { this.users = users; }

    @GetMapping
    public List<AuthService.UserView> list() {
        return users.findAll().stream().map(AuthService::userView).toList();
    }

    @PatchMapping("/{id}")
    public AuthService.UserView update(@PathVariable Long id, @Valid @RequestBody UserUpdate request,
                                       Authentication authentication) {
        UserAccount target = users.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        boolean removesAdmin = target.getRole() == Role.ADMIN && (!request.active() || request.role() != Role.ADMIN);
        if (removesAdmin && users.findAll().stream().filter(UserAccount::isActive).filter(u -> u.getRole() == Role.ADMIN).count() <= 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "At least one active administrator must remain");
        }
        if (target.getEmail().equalsIgnoreCase(authentication.getName()) && !request.active()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You cannot deactivate your own account");
        }
        target.setRole(request.role());
        target.setActive(request.active());
        return AuthService.userView(users.save(target));
    }

    public record UserUpdate(@NotNull Role role, @NotNull Boolean active) {}
}
