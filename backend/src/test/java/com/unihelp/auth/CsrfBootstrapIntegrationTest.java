package com.unihelp.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/**
 * The SPA's real CSRF flow without test helpers: GET /api/auth/csrf sets the XSRF-TOKEN cookie,
 * and a POST that sends the cookie value in X-XSRF-TOKEN is accepted (frontend unihelpApi.js).
 * The extra property gives this class its own application context: the spring-security-test
 * csrf() helper used by other tests permanently wraps the token repository of a cached context.
 */
@SpringBootTest(properties = "unihelp.test.context=csrf-bootstrap")
@AutoConfigureMockMvc
class CsrfBootstrapIntegrationTest {

    @Autowired private MockMvc mvc;

    @Test
    void spaCsrfFlowWorks() throws Exception {
        MvcResult bootstrap = mvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.headerName").value("X-XSRF-TOKEN"))
                .andReturn();
        Cookie cookie = bootstrap.getResponse().getCookie("XSRF-TOKEN");
        assertNotNull(cookie, "XSRF-TOKEN cookie expected");
        String token = JsonPath.read(bootstrap.getResponse().getContentAsString(), "$.token");
        assertEquals(cookie.getValue(), token);

        String body = "{\"email\":\"ali@gmail.com\",\"password\":\"Secret123\"}";
        // Without the header the request is refused by the CSRF filter ...
        mvc.perform(post("/api/auth/register").cookie(cookie)
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());
        // ... with it, the request reaches the controller (400: domain not allowed, FR-01).
        mvc.perform(post("/api/auth/register").cookie(cookie).header("X-XSRF-TOKEN", token)
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value(AuthService.DOMAIN_NOT_ALLOWED));
    }
}
