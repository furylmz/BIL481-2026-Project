package com.unihelp.common;

import com.unihelp.post.PostController;
import com.unihelp.admin.AdminController;
import jakarta.validation.ConstraintViolationException;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

/** Map method-level query validation to 400 rather than a generic server error. */
@RestControllerAdvice(assignableTypes = {PostController.class, AdminController.class})
public class PostApiErrors {
    @ExceptionHandler(ConstraintViolationException.class)
    public ProblemDetail invalidQuery(ConstraintViolationException exception) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Invalid query parameters");
    }
}
