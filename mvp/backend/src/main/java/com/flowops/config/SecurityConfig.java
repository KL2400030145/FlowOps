package com.flowops.config;

import com.flowops.auth.JwtAuthenticationFilter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import java.util.Arrays;
import java.util.List;

@Configuration
public class SecurityConfig {
    @Bean
    PasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(12); }

    @Bean
    CorsConfigurationSource corsConfigurationSource(@Value("${flowops.cors.allowed-origins}") String origins) {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(Arrays.stream(origins.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList());
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept"));
        config.setExposedHeaders(List.of("Content-Disposition"));
        config.setAllowCredentials(false);
        config.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", config);
        return source;
    }

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, JwtAuthenticationFilter jwtFilter) throws Exception {
        http.csrf(csrf -> csrf.disable())
                .cors(cors -> {})
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(errors -> errors
                        .authenticationEntryPoint((request, response, ex) -> {
                            response.setStatus(401);
                            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                            response.getWriter().write("{\"status\":401,\"error\":\"Authentication required or token expired\"}");
                        })
                        .accessDeniedHandler((request, response, ex) -> {
                            response.setStatus(403);
                            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                            response.getWriter().write("{\"status\":403,\"error\":\"You do not have permission to perform this action\"}");
                        }))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/api/health", "/api/auth/register", "/api/auth/login", "/api/auth/forgot-password").permitAll()
                        .requestMatchers("/api/auth/**").authenticated()
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")

                        .requestMatchers(HttpMethod.GET, "/api/inventory", "/api/inventory/**").hasAnyRole("ADMIN", "INVENTORY_MANAGER", "PROCUREMENT_STAFF", "VIEWER")
                        .requestMatchers(HttpMethod.GET, "/api/movements", "/api/movements/**").hasAnyRole("ADMIN", "INVENTORY_MANAGER", "VIEWER")
                        .requestMatchers(HttpMethod.GET, "/api/alerts", "/api/alerts/**").hasAnyRole("ADMIN", "INVENTORY_MANAGER", "VIEWER")
                        .requestMatchers(HttpMethod.GET, "/api/suppliers", "/api/suppliers/**").hasAnyRole("ADMIN", "PROCUREMENT_STAFF", "VIEWER")
                        .requestMatchers(HttpMethod.GET, "/api/purchase-orders", "/api/purchase-orders/**").hasAnyRole("ADMIN", "PROCUREMENT_STAFF", "VIEWER")
                        .requestMatchers(HttpMethod.GET, "/api/analytics", "/api/analytics/**").hasAnyRole("ADMIN", "INVENTORY_MANAGER", "PROCUREMENT_STAFF", "VIEWER")
                        .requestMatchers(HttpMethod.POST, "/api/simulations/**").hasAnyRole("ADMIN", "INVENTORY_MANAGER")

                        .requestMatchers("/api/inventory", "/api/inventory/**", "/api/movements", "/api/movements/**",
                                "/api/alerts", "/api/alerts/**").hasAnyRole("ADMIN", "INVENTORY_MANAGER")
                        .requestMatchers("/api/suppliers", "/api/suppliers/**", "/api/purchase-orders",
                                "/api/purchase-orders/**").hasAnyRole("ADMIN", "PROCUREMENT_STAFF")

                        .requestMatchers(HttpMethod.GET, "/api/reports/inventory/export", "/api/reports/low-stock/export",
                                "/api/reports/movements/export").hasAnyRole("ADMIN", "INVENTORY_MANAGER")
                        .requestMatchers(HttpMethod.GET, "/api/reports/suppliers/export",
                                "/api/reports/purchase-orders/export").hasAnyRole("ADMIN", "PROCUREMENT_STAFF")
                        .anyRequest().denyAll())
                .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }
}
