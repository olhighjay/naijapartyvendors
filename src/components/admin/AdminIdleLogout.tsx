/**
 * Signs internal users out after 60 minutes of inactivity.
 * Activity (pointer/keyboard/scroll/focus) resets the timer and periodically
 * refreshes the NextAuth session cookie so the idle window slides.
 */
"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import { logoutDueToIdleFormAction } from "@/app/actions/form-wrappers";
import { ADMIN_IDLE_TIMEOUT_MS } from "@/utils/constants";

const ACTIVITY_EVENTS: Array<keyof DocumentEventMap> = [
  "pointerdown",
  "keydown",
  "scroll",
  "touchstart",
  "mousemove",
];

/** Don’t hammer /api/auth/session — throttle refreshes while the user is active. */
const SESSION_TOUCH_MIN_MS = 60_000;

export function AdminIdleLogout() {
  const router = useRouter();
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTouchRef = useRef(0);
  const loggingOutRef = useRef(false);

  useEffect(() => {
    function clearIdleTimer() {
      if (idleTimerRef.current) {
        clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
    }

    async function signOutForIdle() {
      if (loggingOutRef.current) return;
      loggingOutRef.current = true;
      clearIdleTimer();
      try {
        // Server action redirects to /admin/login?reason=idle
        await logoutDueToIdleFormAction();
      } catch (error) {
        if (isRedirectError(error)) throw error;
        router.replace("/admin/login?reason=idle");
        router.refresh();
      }
    }

    function scheduleIdleTimer() {
      clearIdleTimer();
      idleTimerRef.current = setTimeout(() => {
        void signOutForIdle();
      }, ADMIN_IDLE_TIMEOUT_MS);
    }

    function touchSession() {
      const now = Date.now();
      if (now - lastTouchRef.current < SESSION_TOUCH_MIN_MS) return;
      lastTouchRef.current = now;
      // Extends JWT expiry when updateAge has elapsed (Auth.js session endpoint)
      void fetch("/api/auth/session", { credentials: "same-origin" }).catch(() => {
        // Ignore network blips; idle timer still protects the UI
      });
    }

    function onActivity() {
      if (loggingOutRef.current) return;
      if (document.visibilityState === "hidden") return;
      scheduleIdleTimer();
      touchSession();
    }

    function onVisibility() {
      if (document.visibilityState === "visible") onActivity();
    }

    scheduleIdleTimer();
    touchSession();

    for (const event of ACTIVITY_EVENTS) {
      document.addEventListener(event, onActivity, { passive: true });
    }
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearIdleTimer();
      for (const event of ACTIVITY_EVENTS) {
        document.removeEventListener(event, onActivity);
      }
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [router]);

  return null;
}
