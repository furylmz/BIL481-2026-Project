package com.unihelp.auth;

import org.springframework.data.jpa.repository.JpaRepository;

/** Allow-list look-up for FR-01; the primary key is the normalized domain. */
public interface AllowedDomainRepository extends JpaRepository<AllowedDomain, String> {
}
