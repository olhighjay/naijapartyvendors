/**
 * Fixed top stack of toast notifications.
 * Subscribes to `useToastStore` and re-renders when toasts are added/removed.
 */
"use client";

import { useToastStore } from "@/stores/toast-store";

/** Tailwind classes for each toast tone */
function toneClasses(tone: "success" | "error" | "info") {
  switch (tone) {
    case "success":
      return "bg-[#D0F1E1] text-[#027A48] ring-[#12B76A]/30";
    case "error":
      return "bg-[#F9D1D3] text-[#B42318] ring-[#E31B23]/30";
    default:
      return "bg-white text-foreground ring-border";
  }
}

export function ToastViewport() {
  const toasts = useToastStore((state) => state.toasts);
  const dismissToast = useToastStore((state) => state.dismissToast);

  // Nothing to show
  if (toasts.length === 0) return null;

  return (
    // pointer-events-none on the container so empty space doesn’t block clicks;
    // each toast re-enables pointer events on itself
    <div
      className="pointer-events-none fixed inset-x-0 top-4 z-[120] flex flex-col items-center gap-2 px-4"
      aria-live="polite" // screen readers announce new toasts
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex max-w-md items-start gap-3 rounded-xl px-4 py-3 text-sm shadow-lg ring-1 ${toneClasses(toast.tone)}`}
          role="status"
        >
          <p className="flex-1">{toast.message}</p>
          <button
            type="button"
            className="shrink-0 text-current/70 transition hover:text-current"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
          >
            {/* X icon */}
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      ))}
    </div>
  );
}
