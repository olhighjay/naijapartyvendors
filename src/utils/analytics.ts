/** GA4 bridge helpers (SDD analytics). Safe no-ops when gtag is absent. */

export type AnalyticsEventName =
  | "view_vendor_profile"
  | "whatsapp_enquiry_click"
  | "search"
  | "vendor_registration_submit"
  | "rating_submit";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function trackEvent(
  name: AnalyticsEventName,
  params?: Record<string, string | number | boolean | undefined>,
) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  window.gtag("event", name, params);
}
