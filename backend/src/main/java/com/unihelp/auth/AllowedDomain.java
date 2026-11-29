package com.unihelp.auth;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * One e-mail domain that may register (FR-01), e.g. {@code etu.edu.tr}. Stored lower-case
 * without "@"; registration requires an exact match, never a suffix match (Design Document §2.2.1).
 */
@Entity
@Table(name = "allowed_domains")
public class AllowedDomain {
    @Id
    @Column(length = 253)
    private String domain;

    protected AllowedDomain() {
        // JPA
    }

    public AllowedDomain(String domain) {
        this.domain = domain;
    }

    public String getDomain() { return domain; }
}
