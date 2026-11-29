package com.unihelp.auth;

import java.util.Arrays;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Start-up data for UC1/UC4 (Deployment Plan §3.5.1):
 * <ul>
 *   <li>inserts the configured allowed e-mail domains if they are missing (FR-01);</li>
 *   <li>creates the administrator account from ADMIN_EMAIL / ADMIN_PASSWORD if both are set and
 *       the account does not exist yet. Administrators are never created through the API.</li>
 * </ul>
 */
@Component
public class AuthDataInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AuthDataInitializer.class);

    private final AllowedDomainRepository allowedDomainRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AliasGenerator aliasGenerator;
    private final String allowedDomains;
    private final String adminEmail;
    private final String adminPassword;

    public AuthDataInitializer(AllowedDomainRepository allowedDomainRepository,
                               UserRepository userRepository,
                               PasswordEncoder passwordEncoder,
                               AliasGenerator aliasGenerator,
                               @Value("${unihelp.auth.allowed-domains:etu.edu.tr}") String allowedDomains,
                               @Value("${unihelp.auth.admin.email:}") String adminEmail,
                               @Value("${unihelp.auth.admin.password:}") String adminPassword) {
        this.allowedDomainRepository = allowedDomainRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.aliasGenerator = aliasGenerator;
        this.allowedDomains = allowedDomains;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        Arrays.stream(allowedDomains.split(","))
                .map(domain -> domain.trim().toLowerCase(Locale.ROOT))
                .map(domain -> domain.startsWith("@") ? domain.substring(1) : domain)
                .filter(domain -> !domain.isEmpty())
                .filter(domain -> !allowedDomainRepository.existsById(domain))
                .forEach(domain -> {
                    allowedDomainRepository.save(new AllowedDomain(domain));
                    log.info("Allowed e-mail domain added: {}", domain);
                });

        if (adminEmail == null || adminEmail.isBlank() || adminPassword == null || adminPassword.isBlank()) {
            return;
        }
        String email = AuthServiceImpl.normalizeEmail(adminEmail);
        if (userRepository.existsByEmail(email)) {
            return;
        }
        String alias = aliasGenerator.generate(userRepository::existsByDisplayAlias);
        userRepository.save(User.administrator(email, passwordEncoder.encode(adminPassword), alias));
        log.info("Administrator account created with alias {}", alias);
    }
}
