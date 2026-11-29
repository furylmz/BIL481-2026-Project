package com.unihelp.auth;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.session.FindByIndexNameSessionRepository;
import org.springframework.session.Session;
import org.springframework.stereotype.Component;

/**
 * Ends every open session of a user (FR-28, Design Document §4.1.3). Sessions are indexed by the
 * principal name, which is the user id (see {@code AuthenticatedUser#getName()}).
 */
@Component
public class SessionRevoker {

    private static final Logger log = LoggerFactory.getLogger(SessionRevoker.class);

    private final ObjectProvider<FindByIndexNameSessionRepository<? extends Session>> sessions;

    public SessionRevoker(ObjectProvider<FindByIndexNameSessionRepository<? extends Session>> sessions) {
        this.sessions = sessions;
    }

    /** Returns the number of deleted sessions. */
    public int revokeAll(Long userId) {
        FindByIndexNameSessionRepository<? extends Session> repository = sessions.getIfAvailable();
        if (repository == null) {
            log.warn("No indexed session repository available; sessions of user {} were not revoked", userId);
            return 0;
        }
        var ids = repository.findByPrincipalName(String.valueOf(userId)).keySet();
        ids.forEach(repository::deleteById);
        return ids.size();
    }
}
