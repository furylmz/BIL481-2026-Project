package com.unihelp.auth;

import java.security.SecureRandom;
import java.util.List;
import java.util.function.Predicate;
import org.springframework.stereotype.Component;

/**
 * Public display alias for FR-04: adjective + animal + 3-digit number (e.g. {@code BlueOwl482}).
 * The alias is random and never derived from the e-mail address (NFR-04).
 */
@Component
public class AliasGenerator {

    static final int MAX_THREE_DIGIT_TRIES = 10;
    private static final int MAX_TOTAL_TRIES = 50;

    private static final List<String> ADJECTIVES = List.of(
            "Blue", "Green", "Red", "Silver", "Golden", "Quiet", "Brave", "Clever", "Swift", "Calm",
            "Bright", "Happy", "Kind", "Lucky", "Noble", "Sunny", "Wise", "Gentle", "Bold", "Witty");
    private static final List<String> ANIMALS = List.of(
            "Owl", "Fox", "Wolf", "Bear", "Hawk", "Lynx", "Otter", "Panda", "Tiger", "Eagle",
            "Falcon", "Dolphin", "Rabbit", "Koala", "Heron", "Badger", "Raven", "Seal", "Deer", "Crane");

    private final SecureRandom random = new SecureRandom();

    /**
     * Returns an alias that {@code isTaken} rejects as unused. After 10 three-digit attempts a
     * four-digit number is used; the UNIQUE constraint on display_alias stays the final guard.
     */
    public String generate(Predicate<String> isTaken) {
        for (int attempt = 0; attempt < MAX_TOTAL_TRIES; attempt++) {
            int number = attempt < MAX_THREE_DIGIT_TRIES ? 100 + random.nextInt(900) : 1000 + random.nextInt(9000);
            String alias = pick(ADJECTIVES) + pick(ANIMALS) + number;
            if (!isTaken.test(alias)) {
                return alias;
            }
        }
        throw new IllegalStateException("Could not generate a unique display alias");
    }

    private String pick(List<String> words) {
        return words.get(random.nextInt(words.size()));
    }
}
