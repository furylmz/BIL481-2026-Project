package com.unihelp.admin;

import com.unihelp.admin.dto.*;
import com.unihelp.auth.*;
import com.unihelp.common.CurrentActor;
import com.unihelp.post.*;
import com.unihelp.report.*;
import org.springframework.data.domain.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Local moderation transaction; account/session changes remain in AuthService. */
@Service
@Transactional
public class AdminServiceImpl implements AdminService {
    private final PostRepository posts;
    private final PostServiceImpl postService;
    private final ReportRepository reports;
    private final UserRepository accounts;
    private final AuthService auth;
    private final UserQuery aliases;
    private final CurrentActor actor;
    private final AuditRepository audit;
    public AdminServiceImpl(PostRepository posts, PostServiceImpl postService, ReportRepository reports,
                            UserRepository accounts, AuthService auth, UserQuery aliases,
                            CurrentActor actor, AuditRepository audit) {
        this.posts = posts; this.postService = postService; this.reports = reports;
        this.accounts = accounts; this.auth = auth; this.aliases = aliases; this.actor = actor; this.audit = audit;
    }
    @Override @Transactional(readOnly = true)
    public Page<ReportedPostDto> listReportedPosts(Pageable page) {
        admin(actor.adminId());
        return posts.findAll((root, query, cb) -> {
            var sub = query.subquery(Long.class);
            var report = sub.from(Report.class);
            sub.select(report.get("postId"));
            if (query.getResultType() != Long.class) query.orderBy(cb.asc(cb.<Integer>selectCase().when(cb.equal(root.get("status"), PostStatus.HIDDEN), 0).otherwise(1)), cb.desc(root.get("createdAt")));
            return root.get("id").in(sub);
        }, PageRequest.of(page.getPageNumber(), 20)).map(this::entry);
    }
    @Override public ReportedPostDto moderatePost(Long id, ModerationAction action, Long adminId) {
        admin(adminId);
        if (action == null) throw error(HttpStatus.BAD_REQUEST, "Moderation action required");
        Post post = posts.findLockedById(id).orElseThrow(() -> error(HttpStatus.NOT_FOUND, "Post not found"));
        if (action == ModerationAction.REMOVE) {
            postService.remove(post);
            audit.save(new AuditEntry(adminId, "REMOVE", "POST", id));
            return null;
        }
        if (post.getStatus() == PostStatus.ARCHIVED) throw error(HttpStatus.CONFLICT, "Archived post cannot be restored");
        if (post.getStatus() == PostStatus.HIDDEN) post.changeStatus(PostStatus.ACTIVE);
        reports.findByPostIdOrderByCreatedAtAsc(id).forEach(Report::markReviewed);
        audit.save(new AuditEntry(adminId, "RESTORE", "POST", id));
        return entry(post);
    }
    @Override public AccountStatusDto setSuspension(Long userId, boolean suspended, Long adminId) {
        admin(adminId);
        AccountStatus status = auth.setSuspended(userId, suspended);
        audit.save(new AuditEntry(adminId, suspended ? "SUSPEND" : "UNSUSPEND", "USER", userId));
        return new AccountStatusDto(userId, aliases.getDisplayAlias(userId), status);
    }
    @Transactional(readOnly = true)
    public Page<AuditRecord> auditLog(Pageable page) {
        admin(actor.adminId());
        return audit.findAll(PageRequest.of(page.getPageNumber(), 20, Sort.by(Sort.Direction.DESC, "createdAt", "id"))).map(e -> new AuditRecord(e.getId(), e.getActorId(), e.getAction(), e.getTargetType(), e.getTargetId(), e.getCreatedAt()));
    }
    public record AuditRecord(Long id, Long actorId, String action, String targetType, Long targetId, java.time.Instant createdAt) { }

    private void admin(Long id) {
        User user = accounts.findById(id).orElseThrow(() -> error(HttpStatus.FORBIDDEN, "Administrator access required"));
        if (user.getRole() != Role.ADMIN || user.getStatus() != AccountStatus.ACTIVE)
            throw error(HttpStatus.FORBIDDEN, "Administrator access required");
    }
    private ReportedPostDto entry(Post post) {
        var rows = reports.findByPostIdOrderByCreatedAtAsc(post.getId());
        long open = rows.stream().filter(r -> !r.isReviewed()).count();
        return new ReportedPostDto(post.getId(), post.getTitle(), post.getStatus(), post.getAuthorId(), aliases.getDisplayAlias(post.getAuthorId()),
                open, post.getStatus() == PostStatus.HIDDEN && open > 0,
                rows.stream().map(r -> new ReportEntryDto(r.getId(), r.getReason(), r.getComment(), aliases.getDisplayAlias(r.getReporterId()), r.isReviewed(), r.getCreatedAt())).toList());
    }
    private ResponseStatusException error(HttpStatus status, String detail) { return new ResponseStatusException(status, detail); }
}
