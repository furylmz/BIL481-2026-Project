package com.unihelp.report;

import com.unihelp.post.PostModeration;
import com.unihelp.post.PostQuery.PostSummary;
import com.unihelp.post.PostStatus;
import com.unihelp.report.dto.CreateReportRequest;
import com.unihelp.report.dto.ReportResponse;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Reporting part of UC4 (T3.9, Design Document §2.2.4 "unique reports and auto-hide").
 * One transaction per report, under a row lock on the post, so the count and the status change
 * are atomic also when several students report the same post at the same time.
 */
@Service
public class ReportServiceImpl implements ReportService {

    /** Exact text expected by the frontend error map (translations.js), FR-25. */
    static final String ALREADY_REPORTED = "You have already reported this post.";
    static final String POST_NOT_FOUND = "Post not found";

    private static final Logger log = LoggerFactory.getLogger(ReportServiceImpl.class);
    private static final Pattern HTML_TAGS = Pattern.compile("<[^>]*>");
    private static final Pattern CONTROL_CHARS = Pattern.compile("[\\p{Cntrl}&&[^\\n\\t]]");

    private final ReportRepository reportRepository;
    private final PostModeration postModeration;

    public ReportServiceImpl(ReportRepository reportRepository, PostModeration postModeration) {
        this.reportRepository = reportRepository;
        this.postModeration = postModeration;
    }

    @Override
    @Transactional
    public ReportResponse submitReport(Long postId, Long reporterId, CreateReportRequest request) {
        // 1. The post must exist and be visible to students; the row lock serializes reports.
        PostSummary post = postModeration.lockForModeration(postId);
        if (post == null || (post.status() != PostStatus.ACTIVE && post.status() != PostStatus.RESOLVED)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, POST_NOT_FOUND);
        }
        // 2. One report per student and post (FR-25).
        if (reportRepository.existsByPostIdAndReporterId(postId, reporterId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, ALREADY_REPORTED);
        }
        // 3. Sanitized comment, then store. The UNIQUE constraint stops a concurrent duplicate.
        Report report;
        try {
            report = reportRepository.saveAndFlush(new Report(postId, reporterId, request.reason(),
                    sanitizeComment(request.comment())));
        } catch (DataIntegrityViolationException duplicate) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, ALREADY_REPORTED);
        }
        // 4. More than HIDE_THRESHOLD unreviewed unique reports → HIDDEN (FR-26). The admin alert
        //    is derived from the stored data: HIDDEN + unreviewed reports (Design Document step 5).
        long openReports = reportRepository.countByPostIdAndReviewedFalse(postId);
        if (openReports > HIDE_THRESHOLD) {
            postModeration.hide(postId);
            log.info("Post {} hidden after {} unique reports; waiting for administrator review", postId, openReports);
        }
        // The response never shows the count or the hidden state, so the threshold cannot be probed.
        return new ReportResponse(report.getId(), postId, report.getReason(), report.getCreatedAt());
    }

    /**
     * Comment is optional plain text: HTML tags and control characters are removed, blank
     * becomes null. The SPA additionally renders it as text, never as HTML (FR-13, NFR-03).
     */
    static String sanitizeComment(String comment) {
        if (comment == null) {
            return null;
        }
        String cleaned = CONTROL_CHARS.matcher(HTML_TAGS.matcher(comment).replaceAll("")).replaceAll("").trim();
        return cleaned.isEmpty() ? null : cleaned;
    }
}
