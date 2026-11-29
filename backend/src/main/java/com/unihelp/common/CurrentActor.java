package com.unihelp.common;

import com.unihelp.auth.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Component;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** Trusted servlet principal boundary. Auth must publish the numeric user id as principal name.
 * No identity is accepted from headers, body fields or query parameters. */
@Component
public class CurrentActor {
    private final HttpServletRequest request;
    private final UserRepository users;
    public CurrentActor(HttpServletRequest request, UserRepository users) {
        this.request = request; this.users = users;
    }
    public Long userId() {
        if (request.getUserPrincipal() == null) throw error(HttpStatus.UNAUTHORIZED, "Authentication required");
        final Long id;
        try { id = Long.valueOf(request.getUserPrincipal().getName()); }
        catch (NumberFormatException e) { throw error(HttpStatus.UNAUTHORIZED, "Invalid authenticated principal"); }
        User user = users.findById(id).orElseThrow(() -> error(HttpStatus.UNAUTHORIZED, "Unknown account"));
        if (user.getStatus() != AccountStatus.ACTIVE) throw error(HttpStatus.FORBIDDEN, "An active verified account is required");
        return id;
    }
    public Long adminId() {
        Long id = userId();
        if (users.findById(id).orElseThrow().getRole() != Role.ADMIN)
            throw error(HttpStatus.FORBIDDEN, "Administrator access required");
        return id;
    }
    private ResponseStatusException error(HttpStatus status, String reason) { return new ResponseStatusException(status, reason); }
}
