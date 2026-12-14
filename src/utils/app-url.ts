/** Public base URL for absolute links (verification emails, WhatsApp). */
export function getAppUrl(): string {
  const configured = process.env.APP_URL?.trim().replace(/\/$/, "");
  if (configured) return configured;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

/** Absolute URL for a site path or media path (OG images, share links). */
export function absoluteUrl(pathOrUrl: string): string {
  const value = pathOrUrl.trim();
  if (!value) return getAppUrl();
  if (/^https?:\/\//i.test(value)) return value;
  return `${getAppUrl()}${value.startsWith("/") ? value : `/${value}`}`;
}

export function publicVendorUrl(slug: string): string {
  return absoluteUrl(`/vendors/${encodeURIComponent(slug)}`);
}

export function verificationUrl(token: string): string {
  return `${getAppUrl()}/verify/${encodeURIComponent(token)}`;
}

/** Invite activation link for a new internal user. */
export function adminInviteUrl(token: string): string {
  return `${getAppUrl()}/admin/activate/${encodeURIComponent(token)}`;
}

/** Forgot-password reset link. */
export function adminPasswordResetUrl(token: string): string {
  return `${getAppUrl()}/admin/reset-password/${encodeURIComponent(token)}`;
}

/** Cancel a recent password change (restore previous password). */
export function adminPasswordChangeCancelUrl(token: string): string {
  return `${getAppUrl()}/admin/cancel-password-change/${encodeURIComponent(token)}`;
}
