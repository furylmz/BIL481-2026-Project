package com.unihelp.auth.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.authentication.www.BasicAuthenticationFilter;
import org.springframework.security.web.context.DelegatingSecurityContextRepository;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.RequestAttributeSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Spring Security configuration for UC1 (T3.1, Design Document §2.2.1 step 6 and §4.1.3).
 * <ul>
 *   <li>Server-side session (Spring Session JDBC), HttpOnly SameSite=Lax cookie, 60-minute idle
 *       timeout (FR-07); the session id is replaced at login against session fixation.</li>
 *   <li>CSRF protection for every state-changing request: the SPA reads the {@code XSRF-TOKEN}
 *       cookie and sends it back as the {@code X-XSRF-TOKEN} header.</li>
 *   <li>Only register, verify, login, logout and the CSRF bootstrap are open to guests;
 *       {@code /api/admin/**} requires ROLE_ADMIN; every other API call needs a session.</li>
 * </ul>
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    SecurityFilterChain apiSecurity(HttpSecurity http, SecurityContextRepository securityContextRepository,
                                    ObjectMapper objectMapper) throws Exception {
        SecurityProblemHandler problems = new SecurityProblemHandler(objectMapper);
        CookieCsrfTokenRepository csrfTokens = CookieCsrfTokenRepository.withHttpOnlyFalse();
        http
            .csrf(csrf -> csrf
                .csrfTokenRepository(csrfTokens)
                // Plain (non-XOR) token: the SPA sends the raw cookie value back in the header.
                .csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler()))
            // Renews the XSRF-TOKEN cookie on every response, also right after login/logout.
            .addFilterAfter(new CsrfCookieFilter(), BasicAuthenticationFilter.class)
            .securityContext(context -> context.securityContextRepository(securityContextRepository))
            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED)
                .sessionFixation(fixation -> fixation.changeSessionId()))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.POST, "/api/auth/register", "/api/auth/login", "/api/auth/logout")
                    .permitAll()
                .requestMatchers(HttpMethod.GET, "/api/auth/verify", "/api/auth/csrf").permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .requestMatchers("/api/**").authenticated()
                .anyRequest().permitAll())
            .exceptionHandling(errors -> errors
                .authenticationEntryPoint(problems)
                .accessDeniedHandler(problems))
            // Logout deletes the server-side session; the old cookie stops working at once (FR-05).
            .logout(logout -> logout
                .logoutUrl("/api/auth/logout")
                .deleteCookies("SESSION", "JSESSIONID")
                .logoutSuccessHandler((request, response, authentication) -> {
                    // Logout clears the CSRF token; issue a fresh one so the SPA can log in again
                    // without reloading the page.
                    csrfTokens.saveToken(csrfTokens.generateToken(request), request, response);
                    new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT)
                            .onLogoutSuccess(request, response, authentication);
                }))
            .httpBasic(basic -> basic.disable())
            .formLogin(form -> form.disable());
        return http.build();
    }

    /** Shared by the filter chain and {@code AuthController}, which stores the context at login. */
    @Bean
    SecurityContextRepository securityContextRepository() {
        return new DelegatingSecurityContextRepository(
                new RequestAttributeSecurityContextRepository(),
                new HttpSessionSecurityContextRepository());
    }

    /** Salted BCrypt (NFR-02); strength 12 in production, lower only in automated tests. */
    @Bean
    PasswordEncoder passwordEncoder(@Value("${unihelp.auth.bcrypt-strength:12}") int strength) {
        return new BCryptPasswordEncoder(strength);
    }

    /** Loads the deferred CSRF token so that the cookie is written on every response. */
    static final class CsrfCookieFilter extends OncePerRequestFilter {
        @Override
        protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                        FilterChain filterChain) throws ServletException, IOException {
            CsrfToken token = (CsrfToken) request.getAttribute(CsrfToken.class.getName());
            if (token != null) {
                token.getToken();
            }
            filterChain.doFilter(request, response);
        }
    }
}
