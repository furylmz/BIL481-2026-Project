package com.unihelp.message;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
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
    void errorReasonIsReturnedInProblemDetail() throws Exception {
        // Until the auth module provides the current user, the endpoint answers 501 with a reason.
        mvc.perform(get("/api/conversations"))
                .andExpect(status().isNotImplemented())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value("Authentication integration pending (T3.1)"));
    }

    @Test
    void invalidMessageBodyIsRejectedAsProblemDetail() throws Exception {
        mvc.perform(post("/api/conversations/1/messages")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
    }
}
