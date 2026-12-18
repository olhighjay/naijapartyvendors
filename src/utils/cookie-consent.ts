/** Cookie consent preference (client-only). Safe to import from client components. */

export type CookieConsentValue = "accepted" | "rejected";

export const COOKIE_CONSENT_STORAGE_KEY = "npv_cookie_consent";
export const COOKIE_CONSENT_CHANGED_EVENT = "npv:cookie-consent-changed";

export function getCookieConsent(): CookieConsentValue | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    if (raw === "accepted" || raw === "rejected") return raw;
  } catch {
    // Private mode / blocked storage
  }
  return null;
}

export function setCookieConsent(value: CookieConsentValue) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, value);
  } catch {
    // Ignore write failures; UI still updates for this session via the event.
  }
  window.dispatchEvent(
    new CustomEvent(COOKIE_CONSENT_CHANGED_EVENT, { detail: { value } }),
  );
}

export function hasAnalyticsConsent() {
  return getCookieConsent() === "accepted";
}
