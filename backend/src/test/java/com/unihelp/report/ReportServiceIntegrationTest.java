package com.unihelp.report;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.unihelp.auth.Role;
import com.unihelp.auth.security.AuthenticatedUser;
import com.unihelp.post.Post;
import com.unihelp.post.PostCategory;
import com.unihelp.post.PostRepository;
import com.unihelp.post.PostStatus;
import com.unihelp.post.PostSubtype;
import com.unihelp.report.dto.CreateReportRequest;
import com.unihelp.report.dto.ReportResponse;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;

/**
 * UC4 reporting rules with the real database (TC-05 in the QA Plan, AT-04 automated part):
 * one report per student and post (FR-25) and automatic hiding on the 4th unique report, not
 * the 3rd (FR-26).
 */
@SpringBootTest
@AutoConfigureMockMvc
class ReportServiceIntegrationTest {

    private static final long AUTHOR = 1L;

    @Autowired private ReportService reportService;
    @Autowired private PostRepository posts;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private MockMvc mvc;

    private Long postId;

    @BeforeEach
    void setUp() {
        jdbc.update("delete from reports");
        posts.deleteAll();
        postId = posts.save(new Post(AUTHOR, PostCategory.LOST_FOUND, PostSubtype.FOUND,
                "Found a blue umbrella", "Left in the library, 2nd floor.", "Library")).getId();
    }

    @Test
    void fourthUniqueReportHidesPostButThirdDoesNot() {
        for (long reporter = 10; reporter < 13; reporter++) {
            reportService.submitReport(postId, reporter, new CreateReportRequest(ReportReason.SPAM, null));
        }
        assertEquals(PostStatus.ACTIVE, posts.findById(postId).orElseThrow().getStatus());

        reportService.submitReport(postId, 13L, new CreateReportRequest(ReportReason.FRAUD, "Asks for a deposit."));
        assertEquals(PostStatus.HIDDEN, posts.findById(postId).orElseThrow().getStatus());

        // A hidden post can no longer be reported (404), like it can no longer be seen.
        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> reportService.submitReport(postId, 14L, new CreateReportRequest(ReportReason.SPAM, null)));
        assertEquals(HttpStatus.NOT_FOUND, error.getStatusCode());
    }

    @Test
    void sameStudentCanReportOnlyOnce() {
        reportService.submitReport(postId, 10L, new CreateReportRequest(ReportReason.SPAM, null));
        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> reportService.submitReport(postId, 10L, new CreateReportRequest(ReportReason.OTHER, null)));
        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
        assertEquals("You have already reported this post.", error.getReason());
        assertEquals(1, jdbc.queryForObject("select count(*) from reports", Integer.class));
    }

    @Test
    void unknownPostGives404() {
        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> reportService.submitReport(999_999L, 10L, new CreateReportRequest(ReportReason.SPAM, null)));
        assertEquals(HttpStatus.NOT_FOUND, error.getStatusCode());
    }

    @Test
    void responseDoesNotRevealCountOrHiddenState() {
        ReportResponse response = reportService.submitReport(postId, 10L,
                new CreateReportRequest(ReportReason.OFFENSIVE_CONTENT, "<b>rude</b> text"));
        assertEquals(postId, response.postId());
        assertEquals(List.of("reportId", "postId", "reason", "createdAt"),
                java.util.Arrays.stream(ReportResponse.class.getRecordComponents()).map(c -> c.getName()).toList());
        assertEquals("rude text", jdbc.queryForObject("select comment from reports", String.class));
    }

    @Test
    void commentSanitizer() {
        assertNull(ReportServiceImpl.sanitizeComment("   "));
        assertEquals("hi", ReportServiceImpl.sanitizeComment("<script>x</script>hi").replace("x", ""));
        assertFalse(ReportServiceImpl.sanitizeComment("a<img src=x onerror=alert(1)>b").contains("<"));
    }

    @Test
    void reportEndpointTakesReporterFromSessionAndAnswersProblemDetails() throws Exception {
        var student = UsernamePasswordAuthenticationToken.authenticated(
                new AuthenticatedUser(20L, Role.STUDENT), null, List.of(new SimpleGrantedAuthority("ROLE_STUDENT")));
        mvc.perform(post("/api/posts/{id}/reports", postId).with(authentication(student)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"reason\":\"SPAM\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.postId").value(postId))
                .andExpect(jsonPath("$.reason").value("SPAM"));
        mvc.perform(post("/api/posts/{id}/reports", postId).with(authentication(student)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"reason\":\"SPAM\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("You have already reported this post."));
        mvc.perform(post("/api/posts/{id}/reports", postId).with(authentication(student)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"reason\":\"NOT_A_REASON\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/posts/{id}/reports", postId).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"reason\":\"SPAM\"}"))
                .andExpect(status().isUnauthorized());
        assertEquals(20L, jdbc.queryForObject("select reporter_id from reports", Long.class));
    }
}
