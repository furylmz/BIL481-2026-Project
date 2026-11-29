package com.unihelp.auth.security;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;

/**
 * The only way controllers obtain the acting user. The id always comes from the authenticated
 * session, never from a request body or parameter (Design Document §1.2, NFR-03).
 */
public final class CurrentUser {

    private CurrentUser() {
    }

    /** Id of the logged-in user; 401 if the request has no authenticated session. */
    public static Long requireId() {
        return require().id();
    }

    /** Principal of the logged-in user; 401 if the request has no authenticated session. */
    public static AuthenticatedUser require() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof AuthenticatedUser user) {
            return user;
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, SecurityProblemHandler.AUTHENTICATION_REQUIRED);
    }
}
