package com.unihelp.auth.security;

import com.unihelp.auth.Role;
import java.io.Serial;
import java.io.Serializable;
import java.security.Principal;

/**
 * Principal stored in the server-side session after a successful login (FR-05).
 * It holds the user id and role only: no e-mail address or password hash is kept in the
 * session (NFR-04). {@link #getName()} returns the id, so Spring Session indexes sessions by
 * user id and suspension can delete all sessions of one user (FR-28).
 */
public record AuthenticatedUser(Long id, Role role) implements Principal, Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @Override
    public String getName() {
        return String.valueOf(id);
    }
}
