package com.unihelp.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/**
 * End-to-end UC1 over HTTP with the real security filter chain, Spring Session JDBC and the
 * H2 database (AT-01 automated part): register → verify → login → /me → logout, plus CSRF,
 * 401/403 answers and the admin role check.
 */
@SpringBootTest
@AutoConfigureMockMvc
@RecordApplicationEvents
class AuthFlowIntegrationTest {

    @Autowired private MockMvc mvc;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private ApplicationEvents events;
    @Autowired private AuthService authService;

    @BeforeEach
    void cleanUsers() {
        jdbc.update("delete from verification_tokens");
        jdbc.update("delete from users");
    }

    @Test
    void registerVerifyLoginMeAndLogout() throws Exception {
        String email = "at.student@etu.edu.tr";

        // FR-01: other domains are rejected and nothing is stored.
        mvc.perform(post("/api/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(body("ali@gmail.com", "Secret123")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value(AuthService.DOMAIN_NOT_ALLOWED));
        assertEquals(0, jdbc.queryForObject("select count(*) from users", Integer.class));

        // FR-02: password policy.
        mvc.perform(post("/api/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(body(email, "weakpass")))
                .andExpect(status().isBadRequest());

        // FR-01 – FR-04: registration creates a PENDING account and a link.
        mvc.perform(post("/api/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(body(email, "Secret123")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.message").value(AuthService.REGISTERED));
        String token = events.stream(VerificationMailRequested.class).findFirst().orElseThrow().rawToken();

        // PENDING cannot log in yet.
        mvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(body(email, "Secret123")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value(AuthService.NOT_VERIFIED));

        // FR-03: verification link.
        mvc.perform(get("/api/auth/verify").param("token", token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value(AuthService.VERIFIED));
        mvc.perform(get("/api/auth/verify").param("token", token))
                .andExpect(status().isBadRequest());
        // Blank token: 400 Problem Details, not a server error (AT-01 run 1 finding).
        mvc.perform(get("/api/auth/verify").param("token", ""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value(AuthService.INVALID_TOKEN));

        // FR-05: login creates a session; the response is the own profile with the alias.
        MvcResult login = mvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(body("  AT.Student@ETU.edu.tr", "Secret123")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.role").value("STUDENT"))
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(cookie().httpOnly("SESSION", true))
                .andReturn();
        Cookie session = login.getResponse().getCookie("SESSION");
        assertNotNull(session);
        String alias = com.jayway.jsonpath.JsonPath.read(login.getResponse().getContentAsString(), "$.displayAlias");
        assertFalse(alias.toLowerCase().contains("student"));

        mvc.perform(get("/api/auth/me").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.displayAlias").value(alias));

        // FR-23: notification setting.
        mvc.perform(patch("/api/auth/me/notifications").cookie(session).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"enabled\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.notificationsEnabled").value(false));

        // Students cannot use the admin API.
        mvc.perform(get("/api/admin/reports").cookie(session))
                .andExpect(status().isForbidden());

        // Logout needs the CSRF token and ends the session at once.
        mvc.perform(post("/api/auth/logout").cookie(session))
                .andExpect(status().isForbidden());
        MvcResult logout = mvc.perform(post("/api/auth/logout").cookie(session).with(csrf()))
                .andExpect(status().isNoContent())
                .andReturn();
        // A fresh CSRF token is issued, so the SPA can log in again without a reload.
        assertTrue(logout.getResponse().getHeaders("Set-Cookie").stream()
                .anyMatch(header -> header.matches("XSRF-TOKEN=[^;]+;.*")), "new XSRF-TOKEN cookie expected");
        mvc.perform(get("/api/auth/me").cookie(session))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void protectedEndpointsNeedSessionAndCsrf() throws Exception {
        mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Please log in to continue."));
        mvc.perform(get("/api/posts")).andExpect(status().isUnauthorized());
        // State-changing request without CSRF token.
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(body("x@etu.edu.tr", "Secret123")))
                .andExpect(status().isForbidden());
        // The CSRF bootstrap itself is checked in CsrfBootstrapIntegrationTest, in a context
        // where the spring-security-test csrf() helper has not replaced the token repository.
    }

    @Test
    void suspensionEndsOpenSessions() throws Exception {
        String email = "susp.student@etu.edu.tr";
        mvc.perform(post("/api/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(body(email, "Secret123")))
                .andExpect(status().isCreated());
        String token = events.stream(VerificationMailRequested.class).findFirst().orElseThrow().rawToken();
        mvc.perform(get("/api/auth/verify").param("token", token)).andExpect(status().isOk());
        Cookie session = mvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(body(email, "Secret123")))
                .andExpect(status().isOk()).andReturn().getResponse().getCookie("SESSION");
        mvc.perform(get("/api/auth/me").cookie(session)).andExpect(status().isOk());

        Long userId = jdbc.queryForObject("select id from users where email = ?", Long.class, email);
        assertEquals(AccountStatus.SUSPENDED, authService.setSuspended(userId, true));

        mvc.perform(get("/api/auth/me").cookie(session)).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(body(email, "Secret123")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value(AuthService.SUSPENDED));
        assertTrue(jdbc.queryForObject("select count(*) from spring_session where principal_name = ?",
                Integer.class, String.valueOf(userId)) == 0);
    }

    private static String body(String email, String password) {
        return "{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}";
    }
}
