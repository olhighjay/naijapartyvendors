export const MIN_PASSWORD_LENGTH = 10;

/** Auto sign-out internal users after this much idle time (60 minutes). */
export const ADMIN_IDLE_TIMEOUT_MS = 60 * 60 * 1000;

/** How often an active admin session may be refreshed (keeps the idle window sliding). */
export const ADMIN_SESSION_UPDATE_AGE_SEC = 60;

/** Max length for category description (admin forms + table). */
export const CATEGORY_DESCRIPTION_MAX_LENGTH = 150;

/** Invite / forgot-password / password-change-cancel token lifetime (72 hours). */
export const ADMIN_AUTH_TOKEN_TTL_MS = 72 * 60 * 60 * 1000;

/** Max length for optional invite note on internal users. */
export const ADMIN_INVITE_NOTE_MAX_LENGTH = 500;
