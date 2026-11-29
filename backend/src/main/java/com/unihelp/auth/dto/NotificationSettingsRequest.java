package com.unihelp.auth.dto;

import jakarta.validation.constraints.NotNull;

/** Body of PATCH /api/auth/me/notifications: {"enabled": true | false} (FR-23). */
public record NotificationSettingsRequest(@NotNull Boolean enabled) {
}
