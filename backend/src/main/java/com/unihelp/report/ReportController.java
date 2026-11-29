package com.unihelp.report;

import com.unihelp.auth.security.CurrentUser;
import com.unihelp.report.dto.CreateReportRequest;
import com.unihelp.report.dto.ReportResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** REST endpoint for reporting a post (UC4, Design Document §2.3.4). */
@RestController
public class ReportController {
    private final ReportService reportService;

    public ReportController(ReportService reportService) { this.reportService = reportService; }

    /** 201 on success; 404 post not visible; 409 "You have already reported this post." (FR-25). */
    @PostMapping("/api/posts/{id}/reports")
    @ResponseStatus(HttpStatus.CREATED)
    public ReportResponse report(@PathVariable("id") Long postId,
                                 @Valid @RequestBody CreateReportRequest request) {
        // The reporter id comes from the session, never from the request body.
        return reportService.submitReport(postId, CurrentUser.requireId(), request);
    }
}
