package com.unihelp.message;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.unihelp.auth.Role;
import com.unihelp.auth.security.AuthenticatedUser;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Error responses use RFC 9457 Problem Details with the message in "detail", which the frontend
 * shows to the user (Design Document §2.3.1). Checked on the messaging endpoints.
 */
@SpringBootTest
@AutoConfigureMockMvc
class MessageApiErrorFormatTest {

    @Autowired private MockMvc mvc;

    @Test
    void requestWithoutSessionIsRejectedAsProblemDetail() throws Exception {
        // Since UC1 is integrated, protected endpoints answer 401 without a logged-in session.
        mvc.perform(get("/api/conversations"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value("Please log in to continue."));
    }

    @Test
    void invalidMessageBodyIsRejectedAsProblemDetail() throws Exception {
        var student = UsernamePasswordAuthenticationToken.authenticated(
                new AuthenticatedUser(2L, Role.STUDENT), null, List.of(new SimpleGrantedAuthority("ROLE_STUDENT")));
        mvc.perform(post("/api/conversations/1/messages")
                        .with(authentication(student))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
    }
}
