package com.unihelp.auth;

import com.unihelp.auth.dto.AccountDto;
import com.unihelp.auth.dto.CsrfTokenDto;
import com.unihelp.auth.dto.LoginRequest;
import com.unihelp.auth.dto.MessageResponse;
import com.unihelp.auth.dto.NotificationSettingsRequest;
import com.unihelp.auth.dto.RegisterRequest;
import com.unihelp.auth.security.CurrentUser;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.ConstraintViolationException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints of UC1 (Design Document §2.3.1). {@code POST /api/auth/logout} is handled by the
 * Spring Security logout filter (see {@code SecurityConfig}): it deletes the session and answers 204.
 */
@RestController
@RequestMapping("/api/auth")
@Validated
public class AuthController {
    private final AuthService authService;
    private final SecurityContextRepository securityContextRepository;

    public AuthController(AuthService authService, SecurityContextRepository securityContextRepository) {
        this.authService = authService;
        this.securityContextRepository = securityContextRepository;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public MessageResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @GetMapping("/verify")
    public MessageResponse verify(@RequestParam("token") @NotBlank String token) {
        return authService.verify(token);
    }

    /**
     * On success the security context is stored in a NEW server-side session (the old one, if
     * any, is invalidated against session fixation); the browser gets an HttpOnly cookie (FR-05).
     */
    @PostMapping("/login")
    public AccountDto login(@Valid @RequestBody LoginRequest request,
                            HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        AuthService.LoginResult result = authService.authenticate(request);

        HttpSession previous = httpRequest.getSession(false);
        if (previous != null) {
            previous.invalidate();
        }
        httpRequest.getSession(true);

        var authority = new SimpleGrantedAuthority("ROLE_" + result.principal().role().name());
        var authentication = UsernamePasswordAuthenticationToken.authenticated(result.principal(), null, List.of(authority));
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, httpRequest, httpResponse);
        return result.account();
    }

    /** Own profile of the logged-in user; 401 without a session. Used by the SPA on start-up. */
    @GetMapping("/me")
    public AccountDto me() {
        return authService.getOwnAccount(CurrentUser.requireId());
    }

    /** Turns e-mail notifications on or off (FR-23). */
    @PatchMapping("/me/notifications")
    public AccountDto updateNotifications(@Valid @RequestBody NotificationSettingsRequest request) {
        return authService.setNotificationsEnabled(CurrentUser.requireId(), request.enabled());
    }

    /**
     * A missing or blank verification token fails the {@code @NotBlank} parameter check; answer
     * 400 with the same message as an unknown token instead of a 500 (found in AT-01 run 1).
     */
    @ExceptionHandler(ConstraintViolationException.class)
    public ProblemDetail invalidParameter(ConstraintViolationException exception) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, AuthService.INVALID_TOKEN);
    }

    /**
     * CSRF bootstrap for the SPA: loading the token writes the {@code XSRF-TOKEN} cookie, whose
     * value must be sent back as the {@code X-XSRF-TOKEN} header on state-changing requests.
     */
    @GetMapping("/csrf")
    public CsrfTokenDto csrf(CsrfToken token) {
        return new CsrfTokenDto(token.getHeaderName(), token.getToken());
    }
}
