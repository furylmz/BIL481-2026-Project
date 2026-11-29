package com.unihelp.auth;

import java.util.Optional;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Returns the address only for an existing, active account with notifications on (FR-23). */
@Component
public class NotificationAddressQueryImpl implements NotificationAddressQuery {

    private final UserRepository userRepository;

    public NotificationAddressQueryImpl(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<String> findNotificationAddress(Long userId) {
        return userRepository.findById(userId)
                .filter(User::isNotificationsEnabled)
                .filter(user -> user.getStatus() != AccountStatus.PENDING)
                .map(User::getEmail);
    }
}
