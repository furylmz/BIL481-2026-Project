package com.unihelp.post;

import com.fasterxml.jackson.databind.*;
import com.unihelp.auth.*;
import com.unihelp.admin.*;
import com.unihelp.report.*;
import com.unihelp.message.*;
import com.unihelp.post.dto.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.file.*;
import java.time.Instant;
import java.util.*;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.*;
import org.springframework.mock.web.MockMultipartFile;
import com.unihelp.auth.security.AuthenticatedUser;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

/** AT-02 API evidence: real post/admin services, H2 and filesystem, session principal (UC1 security filter chain with CSRF) and alias fixture.
 * Does not assert that registration, session security or the full browser demo is complete. */
@SpringBootTest
@AutoConfigureMockMvc
class PostAcceptanceIntegrationTest {
    static final Path IMAGE_ROOT = Path.of("target", "acceptance-images", UUID.randomUUID().toString()).toAbsolutePath();
    @DynamicPropertySource static void properties(DynamicPropertyRegistry r) {
        r.add("unihelp.posts.image-directory", () -> IMAGE_ROOT.toString());
    }
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired PostRepository posts;
    @Autowired PostImageRepository images;
    @Autowired UserRepository users;
    @Autowired ReportRepository reports;
    @Autowired MessageRepository messages;
    @Autowired ConversationRepository conversations;
    @Autowired AuditRepository audit;
    @Autowired PostServiceImpl service;
    @MockitoBean AuthService auth;
    Long author, other, admin;
    @BeforeEach void data() {
        messages.deleteAll(); conversations.deleteAll(); reports.deleteAll(); images.deleteAll(); posts.deleteAll(); audit.deleteAll(); users.deleteAll();
        author = account("author", Role.STUDENT, AccountStatus.ACTIVE);
        other = account("other", Role.STUDENT, AccountStatus.ACTIVE);
        admin = account("admin", Role.ADMIN, AccountStatus.ACTIVE);
        when(auth.getDisplayAlias(anyLong())).thenAnswer(i -> "Alias" + i.getArgument(0));
    }
    Long account(String name, Role role, AccountStatus status) {
        User user = new User(name + "@etu.edu.tr", "test-hash-not-real", "Alias-" + name);
        ReflectionTestUtils.setField(user, "role", role); ReflectionTestUtils.setField(user, "status", status);
        return users.save(user).getId();
    }
    PostWriteRequest request(String title) {
        return new PostWriteRequest(PostCategory.LOST_FOUND, PostSubtype.LOST, title, "Left near the library entrance.", "Library");
    }
    MockMultipartFile part(PostWriteRequest request) throws Exception {
        return new MockMultipartFile("post", "", "application/json", json.writeValueAsBytes(request));
    }
    MockMultipartFile picture(String format) throws Exception {
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(2, 2, BufferedImage.TYPE_INT_RGB), format, bytes);
        return new MockMultipartFile("image", "image." + format, "image/" + format, bytes.toByteArray());
    }
    /** Logged-in session principal as created by the auth module (UC1), plus the CSRF token. */
    RequestPostProcessor as(Long id) {
        Role role = users.findById(id).orElseThrow().getRole();
        var token = UsernamePasswordAuthenticationToken.authenticated(new AuthenticatedUser(id, role), null,
                List.of(new SimpleGrantedAuthority("ROLE_" + role.name())));
        return r -> csrf().postProcessRequest(authentication(token).postProcessRequest(r));
    }
    RequestPostProcessor asName(String name) {
        var token = new TestingAuthenticationToken(name, null, "ROLE_STUDENT");
        return r -> csrf().postProcessRequest(authentication(token).postProcessRequest(r));
    }
    Long create() throws Exception {
        String body = mvc.perform(multipart("/api/posts").file(part(request("Lost blue umbrella")))
                .with(as(author))).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return json.readTree(body).get("id").asLong();
    }
    @Test void authorCanCreateEditResolveAndDelete() throws Exception {
        Long id = create();
        mvc.perform(multipart("/api/posts/{id}", id).file(part(request("Updated umbrella title"))).with(r -> {r.setMethod("PUT"); return r;})
                .with(as(author))).andExpect(status().isOk()).andExpect(jsonPath("$.title").value("Updated umbrella title"));
        mvc.perform(patch("/api/posts/{id}/resolve",id).with(as(author))).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("RESOLVED"));
        mvc.perform(patch("/api/posts/{id}/resolve",id).with(as(author))).andExpect(status().isOk());
        mvc.perform(get("/api/posts").with(as(other))).andExpect(jsonPath("$.totalElements").value(0));
        mvc.perform(delete("/api/posts/{id}",id).with(as(author))).andExpect(status().isNoContent());
        assertFalse(posts.existsById(id));
    }
    @Test void nonAuthorGets403AndRowsAndImageRemainUnchanged() throws Exception {
        PostDetailDto detail = service.create(author,request("Lost blue umbrella"),picture("png"));
        Post before = posts.findById(detail.id()).orElseThrow();
        String key = images.findByPostId(detail.id()).orElseThrow().getStorageKey();
        byte[] bytes = Files.readAllBytes(IMAGE_ROOT.resolve(key));
        mvc.perform(multipart("/api/posts/{id}",detail.id()).file(part(request("Unauthorized changed title"))).file(picture("jpeg"))
                .with(r -> {r.setMethod("PUT");return r;}).with(as(other))).andExpect(status().isForbidden());
        mvc.perform(delete("/api/posts/{id}",detail.id()).with(as(other))).andExpect(status().isForbidden());
        mvc.perform(patch("/api/posts/{id}/resolve",detail.id()).with(as(other))).andExpect(status().isForbidden());
        Post after = posts.findById(detail.id()).orElseThrow();
        assertEquals(before.getTitle(),after.getTitle()); assertEquals(before.getUpdatedAt(),after.getUpdatedAt());
        assertEquals(PostStatus.ACTIVE, after.getStatus()); assertEquals(key, images.findByPostId(detail.id()).orElseThrow().getStorageKey());
        assertArrayEquals(bytes,Files.readAllBytes(IMAGE_ROOT.resolve(key)));
    }
    @Test void textLengthBoundariesAndInvalidPairRejected() throws Exception {
        for (String title : List.of("abcd", "x".repeat(101))) {
            mvc.perform(multipart("/api/posts").file(part(request(title))).with(as(author))).andExpect(status().isBadRequest());
        }
        mvc.perform(multipart("/api/posts").file(part(new PostWriteRequest(PostCategory.LOST_FOUND, PostSubtype.BOOK,"Valid title","text",null)))
                .with(as(author))).andExpect(status().isBadRequest());
        mvc.perform(multipart("/api/posts").file(part(new PostWriteRequest(PostCategory.LOST_FOUND,PostSubtype.LOST,"Valid title","x".repeat(2001),null)))
                .with(as(author))).andExpect(status().isBadRequest());
        service.create(author,new PostWriteRequest(PostCategory.STUDENT_COOPERATION,PostSubtype.BOOK,"x".repeat(100),"x".repeat(2000),null),null);
        service.create(author,request("abcde"),null);
        assertEquals(2,posts.count());
    }
    @Test void textIsEncodedBeforeStorageAndPublicResponsesHaveNoIdentityFields() throws Exception {
        String body = mvc.perform(multipart("/api/posts").file(part(new PostWriteRequest(PostCategory.LOST_FOUND,PostSubtype.LOST,"<script>alert(1)</script>","<img src=x onerror=alert(1)>","</script>")))
                .with(as(author))).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        JsonNode value = json.readTree(body);
        assertTrue(posts.findById(value.get("id").asLong()).orElseThrow().getTitle().contains("&lt;script&gt;"));
        assertTrue(value.get("description").asText().contains("&lt;img"));
        assertEquals("&lt;/script&gt;",value.get("locationText").asText());
        assertFalse(value.has("authorId")); assertFalse(value.has("email")); assertTrue(value.get("authorAlias").asText().startsWith("Alias"));
        assertFalse(body.contains("@etu.edu.tr"));
    }
    @Test void bothImageFormatsAreServedAndReplacementDeletesOldFile() throws Exception {
        var a = service.create(author,request("Valid image post"),picture("png"));
        String key = images.findByPostId(a.id()).orElseThrow().getStorageKey();
        mvc.perform(get(a.imageUrl()).with(as(other))).andExpect(status().isOk()).andExpect(content().contentType("image/png"));
        service.update(a.id(),author,request("Valid replaced post"),picture("jpeg"));
        assertFalse(Files.exists(IMAGE_ROOT.resolve(key))); assertEquals(1,images.count());
        mvc.perform(get(a.imageUrl()).with(as(other))).andExpect(status().isOk()).andExpect(content().contentType("image/jpeg"));
        service.delete(a.id(),author); assertEquals(0,images.count());
    }
    @Test void duplicateImagesAreRejected() throws Exception {
        mvc.perform(multipart("/api/posts").file(part(request("Two image parts"))).file(picture("png")).file(picture("jpeg"))
                .with(as(author))).andExpect(status().isBadRequest());
        assertEquals(0, posts.count()); assertEquals(0, images.count());
    }
    @Test void exactFiveMegabyteImageAcceptedAndFailedMappingRollsBackFiles() throws Exception {
        byte[] padded = Arrays.copyOf(picture("png").getBytes(), 5_000_000);
        var image = new MockMultipartFile("image", "limit.png", "image/png", padded);
        var result = service.create(author, request("Exact image limit"), image);
        assertNotNull(result.imageUrl());
        long before;
        try (var paths = Files.list(IMAGE_ROOT)) { before = paths.count(); }
        when(auth.getDisplayAlias(author)).thenThrow(new IllegalStateException("Simulated alias lookup failure"));
        assertThrows(IllegalStateException.class, () -> service.create(author, request("Rollback image post"), picture("png")));
        assertEquals(1, posts.count()); assertEquals(1, images.count());
        try (var paths = Files.list(IMAGE_ROOT)) { assertEquals(before, paths.count()); }
    }
    @Test void forgedAndOversizedImageRejectedWithNoStoredPost() throws Exception {
        for (var image : List.of(new MockMultipartFile("image","x.png","image/png","not an image".getBytes()),
                new MockMultipartFile("image","x.gif","image/gif",new byte[]{1}),
                new MockMultipartFile("image","x.png","image/png",new byte[5_000_001]))) {
            int code = mvc.perform(multipart("/api/posts").file(part(request("Valid image post"))).file(image)
                    .with(as(author))).andReturn().getResponse().getStatus();
            assertTrue(code == 400 || code == 413); assertEquals(0,posts.count());
        }
        var wrongMime = new MockMultipartFile("image","fake.png","image/png",picture("jpeg").getBytes());
        mvc.perform(multipart("/api/posts").file(part(request("Wrong MIME post"))).file(wrongMime)
                .with(as(author))).andExpect(status().isBadRequest());
        assertEquals(0,images.count());
    }
    @Test void searchCombinesFiltersLiteralWildcardsAndStablePagination() throws Exception {
        for(int i=0;i<23;i++) service.create(author,request("Umbrella " + i),null);
        service.create(author,request("100%_special! item"),null);
        mvc.perform(get("/api/posts").with(as(other))).andExpect(jsonPath("$.content.length()").value(20)).andExpect(jsonPath("$.totalElements").value(24));
        mvc.perform(get("/api/posts?page=1").with(as(other))).andExpect(jsonPath("$.content.length()").value(4));
        mvc.perform(get("/api/posts?keyword=UMBRELLA&category=LOST_FOUND&subtype=LOST&status=ACTIVE&from=2020-01-01T00:00:00Z&to=2099-01-01T00:00:00Z")
                .with(as(other))).andExpect(jsonPath("$.totalElements").value(23));
        var first = service.search(new PostSearchCriteria(null,null,null,null,null,null),org.springframework.data.domain.PageRequest.of(0,20));
        var second = service.search(new PostSearchCriteria(null,null,null,null,null,null),org.springframework.data.domain.PageRequest.of(1,20));
        assertTrue(first.getContent().get(0).id() > first.getContent().get(19).id());
        assertTrue(first.getContent().stream().noneMatch(a -> second.getContent().stream().anyMatch(b -> a.id().equals(b.id()))));
        mvc.perform(get("/api/posts?keyword=LIBRARY").with(as(other))).andExpect(jsonPath("$.totalElements").value(24));
        assertEquals(1,service.search(new PostSearchCriteria("%_",null,null,null,null,null),org.springframework.data.domain.PageRequest.of(0,20)).getTotalElements());
        mvc.perform(get("/api/posts?keyword=zz-no-match").with(as(other))).andExpect(jsonPath("$.totalElements").value(0));
    }
    @Test void hiddenAndArchivedCannotLeakIntoSearchOrOtherUserDetail() throws Exception {
        Long id = create(); Post p = posts.findById(id).orElseThrow();p.changeStatus(PostStatus.HIDDEN);posts.save(p);
        mvc.perform(get("/api/posts/{id}",id).with(as(other))).andExpect(status().isNotFound());
        mvc.perform(get("/api/posts/{id}",id).with(as(author))).andExpect(status().isOk());
        mvc.perform(get("/api/posts?status=HIDDEN").with(as(other))).andExpect(status().isBadRequest());
        mvc.perform(get("/api/posts?from=2026-12-01T00:00:00Z&to=2020-01-01T00:00:00Z").with(as(other))).andExpect(status().isBadRequest());
        p = posts.findById(id).orElseThrow(); p.changeStatus(PostStatus.ARCHIVED); posts.save(p);
        mvc.perform(get("/api/posts/{id}",id).with(as(other))).andExpect(status().isNotFound());
        mvc.perform(get("/api/posts/{id}",id).with(as(author))).andExpect(status().isOk());
        mvc.perform(get("/api/posts?page=-1").with(as(other))).andExpect(status().isBadRequest());
    }
    @Test void identityComesOnlyFromTrustedPrincipalAndActiveAccounts() throws Exception {
        mvc.perform(get("/api/posts")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/posts").header("X-User-Id",author)).andExpect(status().isUnauthorized());
        Long suspended = account("suspended",Role.STUDENT,AccountStatus.SUSPENDED);
        mvc.perform(get("/api/posts").with(as(suspended))).andExpect(status().isForbidden());
        mvc.perform(get("/api/posts").with(asName("nonnumeric"))).andExpect(status().isUnauthorized());
    }
    @Test void deleteCleansDependentRecordsAndImage() throws Exception {
        var post = service.create(author,request("Post with dependents"),picture("png"));
        String key = images.findByPostId(post.id()).orElseThrow().getStorageKey();
        Conversation c = conversations.save(new Conversation(post.id(),other,author));
        messages.save(new Message(c,other,"encrypted-test-fixture","fixture-iv"));
        reports.save(new Report(post.id(),other,ReportReason.SPAM,"test"));
        service.delete(post.id(),author);
        assertEquals(0,messages.count());assertEquals(0,conversations.count());assertEquals(0,reports.count());assertFalse(Files.exists(IMAGE_ROOT.resolve(key)));
    }
    @Test void adminRestoreReviewsReportsAndRecordsAuditWhileStudentIsForbidden() throws Exception {
        Long id=create(); Post post=posts.findById(id).orElseThrow();post.changeStatus(PostStatus.HIDDEN);posts.save(post);
        reports.save(new Report(id,other,ReportReason.SPAM,"test"));
        mvc.perform(get("/api/admin/reports").with(as(other))).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/reports").with(as(admin))).andExpect(status().isOk()).andExpect(jsonPath("$.content[0].alert").value(true));
        mvc.perform(patch("/api/admin/posts/{id}",id).contentType("application/json").content("{\"action\":\"RESTORE\"}")
                .with(as(admin))).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("ACTIVE"));
        assertEquals(0,reports.countByPostIdAndReviewedFalse(id));assertEquals(1,audit.count());
        mvc.perform(get("/api/admin/reports").with(as(admin))).andExpect(jsonPath("$.content[0].alert").value(false));
        mvc.perform(get("/api/admin/audit-log").with(as(admin))).andExpect(status().isOk()).andExpect(jsonPath("$.content[0].action").value("RESTORE"));
    }
    @Test void adminRemovalAndSuspensionDelegateToAuth() throws Exception {
        Long id=create();
        mvc.perform(patch("/api/admin/posts/{id}",id).contentType("application/json").content("{\"action\":\"REMOVE\"}")
                .with(as(admin))).andExpect(status().isNoContent()); assertFalse(posts.existsById(id));
        when(auth.setSuspended(other,true)).thenReturn(AccountStatus.SUSPENDED);
        mvc.perform(patch("/api/admin/users/{id}/suspension",other).contentType("application/json").content("{\"suspended\":true}")
                .with(as(admin))).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("SUSPENDED"));
        verify(auth).setSuspended(other,true);
    }
}
