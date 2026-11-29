package com.unihelp.auth.dto;

/** CSRF bootstrap response: the header name the SPA must use and the token value. */
public record CsrfTokenDto(String headerName, String token) {
}
