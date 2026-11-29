package com.unihelp;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;

/**
 * Entry point of the UniHelp monolith (controller - service - repository layers, NFR-10).
 * Spring Boot's generated in-memory user is disabled: accounts live only in the users table.
 */
@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
public class UniHelpApplication {

    public static void main(String[] args) {
        SpringApplication.run(UniHelpApplication.class, args);
    }
}
