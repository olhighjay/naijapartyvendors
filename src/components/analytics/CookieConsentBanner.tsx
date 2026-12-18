/**
 * Cookie consent banner. Optional/measurement cookies (e.g. GA4) load only after accept.
 */
"use client";

import Link from "next/link";
import { useEffect, useRef, useSyncExternalStore } from "react";
import {
  COOKIE_CONSENT_CHANGED_EVENT,
  getCookieConsent,
  setCookieConsent,
  type CookieConsentValue,
} from "@/utils/cookie-consent";

type ConsentState = CookieConsentValue | null | undefined;

function subscribe(onStoreChange: () => void) {
  window.addEventListener(COOKIE_CONSENT_CHANGED_EVENT, onStoreChange);
  return () => {
    window.removeEventListener(COOKIE_CONSENT_CHANGED_EVENT, onStoreChange);
  };
}

function getClientSnapshot(): ConsentState {
  return getCookieConsent();
}

/** SSR / pre-hydration: hide banner until we can read localStorage. */
function getServerSnapshot(): ConsentState {
  return undefined;
}

export function CookieConsentBanner() {
  const choice = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );
  const bannerRef = useRef<HTMLDivElement>(null);
  const visible = choice === null;

  useEffect(() => {
    const root = document.documentElement;
    const node = bannerRef.current;
    if (!visible || !node) {
      root.style.removeProperty("--cookie-banner-height");
      return;
    }
    const publish = () => {
      root.style.setProperty("--cookie-banner-height", `${node.offsetHeight}px`);
    };
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(node);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--cookie-banner-height");
    };
  }, [visible]);

  // undefined = not hydrated yet; null = no choice → show banner
  if (choice === undefined || choice !== null) return null;

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Cookie consent"
      ref={bannerRef}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 p-4 shadow-[0_-8px_30px_-18px_rgba(26,31,46,0.35)] backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 max-w-2xl">
          <p className="text-sm font-semibold text-foreground">Cookie settings</p>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            We use essential cookies to keep this site secure and working properly. With your
            consent, we may also use optional cookies to understand how visitors use the directory
            and improve the experience.{" "}
            <Link href="/privacy" className="text-primary underline underline-offset-2">
              Privacy policy
            </Link>
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          <button
            type="button"
            className="inline-flex h-11 items-center justify-center rounded-full border border-border bg-white px-5 text-sm font-semibold text-foreground transition hover:bg-[#faf8f2]"
            onClick={() => setCookieConsent("rejected")}
          >
            Reject optional cookies
          </button>
          <button
            type="button"
            className="inline-flex h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
            onClick={() => setCookieConsent("accepted")}
          >
            Accept cookies
          </button>
        </div>
      </div>
    </div>
  );
}
