package com.unihelp.post;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.unihelp.auth.VerificationMailRequested;
import java.net.CookieManager;
import java.net.CookiePolicy;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Import;
import org.springframework.context.event.EventListener;

import static org.junit.jupiter.api.Assertions.*;

/** UC1-to-UC2 regression over a real HTTP server, with real sessions and CSRF cookies. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {"spring.datasource.url=jdbc:h2:mem:post-session-http;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
                "unihelp.posts.image-directory=target/session-http-images"})
@Import(PostSessionHttpIntegrationTest.MailCapture.class)
class PostSessionHttpIntegrationTest {
    @LocalServerPort int port;
    @Autowired ObjectMapper json;
    @Autowired MailCapture mail;
    @Autowired PostRepository posts;

    @Test
    void verifiedStudentsManagePostsThroughRealSessions() throws Exception {
        Browser author = new Browser();
        Browser other = new Browser();
        Browser guest = new Browser();
        author.registerAndLogin("a");
        other.registerAndLogin("b");
        expect(guest.send("GET", "/api/posts", null, null), 401, "guest feed");

        String initial = post("Lost blue umbrella");
        HttpResponse<String> created = author.write("POST", "/api/posts", initial);
        expect(created, 201, "author create");
        long id = json.readTree(created.body()).get("id").asLong();
        String path = "/api/posts/" + id;
        HttpResponse<String> detail = other.send("GET", path, null, null);
        expect(detail, 200, "other student detail");
        JsonNode data = json.readTree(detail.body());
        assertFalse(data.has("authorId"));
        assertFalse(data.has("email"));
        assertTrue(data.hasNonNull("authorAlias"));

        String snapshot = posts.findById(id).orElseThrow().getTitle();
        expect(other.write("PUT", path, post("Unauthorized change")), 403, "non-author edit");
        expect(other.send("DELETE", path, "", null), 403, "non-author delete");
        expect(other.send("PATCH", path + "/resolve", "", null), 403, "non-author resolve");
        assertEquals(snapshot, posts.findById(id).orElseThrow().getTitle());

        expect(author.write("PUT", path, post("Updated blue umbrella")), 200, "author edit");
        expect(author.send("PATCH", path + "/resolve", "", null), 200, "author resolve");
        expect(author.send("PATCH", path + "/resolve", "", null), 200, "idempotent resolve");
        assertEquals(PostStatus.RESOLVED, posts.findById(id).orElseThrow().getStatus());
        HttpResponse<String> feed = other.send("GET", "/api/posts", null, null);
        expect(feed, 200, "default feed");
        for (JsonNode card : json.readTree(feed.body()).get("content")) {
            assertNotEquals(id, card.get("id").asLong());
        }
        expect(other.send("POST", path + "/conversations",
                json.writeValueAsString(java.util.Map.of("content", "Is this still available?")), "application/json"), 409, "resolved post contact");
        expect(author.send("DELETE", path, "", null), 204, "author delete");
        assertFalse(posts.existsById(id));
        System.out.println("AT-02 Run 2 HTTP session regression PASS: register/verify/login A+B; "
                + "create 201; detail 200 alias-only; non-author PUT/DELETE/resolve 403 unchanged; "
                + "owner edit/resolve 200; default feed excludes resolved; contact 409; delete 204.");
    }

    private String post(String title) throws Exception {
        return json.writeValueAsString(java.util.Map.of("category", "LOST_FOUND", "subtype", "LOST",
                "title", title, "description", "Left near the library.", "locationText", "Library"));
    }

    private void expect(HttpResponse<String> response, int status, String step) {
        assertEquals(status, response.statusCode(), step + ": " + response.body());
        System.out.println("AT-02 HTTP " + step + " -> " + status);
    }

    @TestConfiguration
    static class MailCapture {
        final java.util.Map<String, String> tokens = new java.util.concurrent.ConcurrentHashMap<>();

        @EventListener
        public void capture(VerificationMailRequested event) {
            tokens.put(event.email(), event.rawToken());
        }
    }

    private class Browser {
        final CookieManager cookies = new CookieManager(null, CookiePolicy.ACCEPT_ALL);
        final HttpClient client = HttpClient.newBuilder().cookieHandler(cookies).build();

        void registerAndLogin(String label) throws Exception {
            String email = "run2-" + label + "-" + UUID.randomUUID() + "@etu.edu.tr";
            String credentials = json.writeValueAsString(java.util.Map.of(
                    "email", email, "password", "Run2Secret123"));
            expect(send("POST", "/api/auth/register", credentials, "application/json"), 201, "register " + label);
            String token = mail.tokens.get(email);
            assertNotNull(token, "registration published a verification token");
            expect(send("GET", "/api/auth/verify?token=" + token, null, null), 200, "verify " + label);
            expect(send("POST", "/api/auth/login", credentials, "application/json"), 200, "login " + label);
            expect(send("GET", "/api/auth/me", null, null), 200, "session " + label);
        }

        HttpResponse<String> write(String method, String path, String body) throws Exception {
            String boundary = "unihelp-run2-boundary";
            String multipart = "--" + boundary + "\r\nContent-Disposition: form-data; name=\"post\"\r\n"
                    + "Content-Type: application/json\r\n\r\n" + body + "\r\n--" + boundary + "--\r\n";
            return send(method, path, multipart, "multipart/form-data; boundary=" + boundary);
        }

        HttpResponse<String> send(String method, String path, String body, String type) throws Exception {
            if (!method.equals("GET")) {
                client.send(HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/auth/csrf"))
                        .GET().build(), HttpResponse.BodyHandlers.ofString());
            }
            HttpRequest.Builder request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path));
            if (type != null) request.header("Content-Type", type);
            if (!method.equals("GET")) {
                String token = cookies.getCookieStore().getCookies().stream()
                        .filter(cookie -> cookie.getName().equals("XSRF-TOKEN"))
                        .findFirst().orElseThrow().getValue();
                request.header("X-XSRF-TOKEN", token);
            }
            request.method(method, body == null ? HttpRequest.BodyPublishers.noBody()
                    : HttpRequest.BodyPublishers.ofString(body));
            return client.send(request.build(), HttpResponse.BodyHandlers.ofString());
        }
    }
}
