package com.unihelp.post;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Records the real unmocked integration blocker. Passing this diagnostic is NOT an AT-02 pass. */
@SpringBootTest
@AutoConfigureMockMvc
class PostDemoReadinessTest {
    @Autowired MockMvc mvc;
    @Test void guestCannotReadPostsWithoutAuthentication() throws Exception {
        mvc.perform(post("/api/auth/login").contentType("application/json")
                .content("{\"email\":\"at.author@etu.edu.tr\",\"password\":\"Author2026\"}"))
                .andDo(org.springframework.test.web.servlet.result.MockMvcResultHandlers.print());
        mvc.perform(get("/api/posts"))
                .andDo(org.springframework.test.web.servlet.result.MockMvcResultHandlers.print())
                .andExpect(status().isUnauthorized());
    }
}
