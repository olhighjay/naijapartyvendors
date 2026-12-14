/**
 * Share a vendor’s public profile via WhatsApp, Telegram, Facebook, X, etc.
 * Builds an explicit message body (not just the URL) for messaging apps.
 */
"use client";

import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { useToastStore } from "@/stores/toast-store";

type SharePlatform = {
  id: string;
  label: string;
  color: string;
  icon: ReactNode;
  /** Build an absolute share URL for this platform. */
  buildUrl: (fullMessage: string, pageUrl: string, title: string) => string;
};

function buildFullMessage(title: string, text: string, url: string) {
  const lines: string[] = [];
  const intro = text.trim();
  const name = title.trim();

  if (intro) {
    lines.push(intro);
  } else if (name) {
    lines.push(`Check out ${name} on Naija Party Vendors`);
  } else {
    lines.push("Check out this vendor on Naija Party Vendors");
  }

  lines.push(url.trim());
  return lines.join("\n\n");
}

const platforms: SharePlatform[] = [
  {
    id: "whatsapp",
    label: "WhatsApp",
    color: "bg-[#25D366]/15 text-[#128C7E]",
    buildUrl: (fullMessage) =>
      `https://wa.me/?text=${encodeURIComponent(fullMessage)}`,
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
        <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.9L2 22l5.25-1.38A9.9 9.9 0 1 0 12.04 2Zm0 1.8a8.1 8.1 0 0 1 6.9 12.3l-.3.47.36 1.7-1.75-.35-.46.28a8.1 8.1 0 0 1-11.9-6.9 8.1 8.1 0 0 1 7.15-7.5Zm-3.7 3.5c-.2 0-.5.07-.7.35-.2.28-.8.8-.8 1.95s.82 2.26.93 2.42c.11.15 1.6 2.55 3.95 3.47 1.95.76 2.35.6 2.77.57.42-.04 1.35-.55 1.54-1.08.2-.53.2-.98.14-1.08-.06-.1-.22-.16-.46-.28-.24-.12-1.35-.67-1.56-.74-.2-.08-.36-.12-.52.12-.15.23-.6.74-.74.9-.14.15-.27.17-.5.06-.24-.12-1-.37-1.9-1.17-.7-.62-1.17-1.4-1.3-1.63-.14-.24-.01-.36.1-.48.11-.11.24-.28.36-.42.12-.14.15-.24.24-.4.08-.15.04-.3-.02-.42-.06-.12-.52-1.27-.72-1.73-.19-.45-.38-.38-.52-.38Z" />
      </svg>
    ),
  },
  {
    id: "telegram",
    label: "Telegram",
    color: "bg-[#229ED9]/15 text-[#1A7FB3]",
    buildUrl: (fullMessage, pageUrl) =>
      `https://t.me/share/url?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(fullMessage)}`,
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
        <path d="M21.9 4.4c.3-.1.5.1.4.5l-2.9 14.1c-.2.9-.7 1.1-1.5.7l-4.2-3.1-2 1.9c-.2.2-.4.4-.8.4l.3-4.4 8-7.2c.3-.3-.1-.4-.5-.2l-9.9 6.2-4.2-1.3c-.9-.3-.9-1 .2-1.4L21.9 4.4Z" />
      </svg>
    ),
  },
  {
    id: "facebook",
    label: "Facebook",
    color: "bg-[#1877F2]/15 text-[#1877F2]",
    buildUrl: (_fullMessage, pageUrl) =>
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`,
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
        <path d="M14 9h3V6h-3c-2.2 0-4 1.8-4 4v2H8v3h2v7h3v-7h2.6l.4-3H13v-2c0-.6.4-1 1-1Z" />
      </svg>
    ),
  },
  {
    id: "x",
    label: "X",
    color: "bg-zinc-900/10 text-zinc-900",
    buildUrl: (fullMessage, pageUrl) => {
      // X has a separate url param; keep message without duplicating the link.
      const textOnly = fullMessage.replace(pageUrl, "").trim();
      return `https://twitter.com/intent/tweet?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(textOnly || pageUrl)}`;
    },
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
        <path d="M18.2 3H21l-6.5 7.4L22 21h-6.2l-4.4-5.7L6 21H3.2l7-8L2 3h6.3l4 5.3L18.2 3Zm-1.1 16.2h1.7L7 4.7H5.2l11.9 14.5Z" />
      </svg>
    ),
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    color: "bg-[#0A66C2]/15 text-[#0A66C2]",
    buildUrl: (_fullMessage, pageUrl) =>
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(pageUrl)}`,
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
        <path d="M6.5 8.5A2 2 0 1 1 6.5 4.5a2 2 0 0 1 0 4ZM5 10h3v10H5V10Zm6 0h2.9v1.4h.1c.4-.8 1.4-1.6 2.9-1.6 3.1 0 3.7 2 3.7 4.7V20h-3v-5.3c0-1.3 0-2.9-1.8-2.9s-2 1.4-2 2.8V20h-3V10Z" />
      </svg>
    ),
  },
  {
    id: "email",
    label: "Email",
    color: "bg-[#F79009]/15 text-[#B54708]",
    buildUrl: (fullMessage, _pageUrl, title) =>
      `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(fullMessage)}`,
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m4 7 8 6 8-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
];

export function ShareVendorButton({
  url,
  title,
  text,
  variant = "secondary",
  className = "",
}: {
  url: string;
  title: string;
  text: string;
  variant?: "primary" | "secondary" | "icon";
  className?: string;
}) {
  const showToast = useToastStore((state) => state.showToast);
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const fullMessage = useMemo(
    () => buildFullMessage(title, text, url),
    [title, text, url],
  );

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const base =
    variant === "primary"
      ? "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
      : variant === "icon"
        ? "inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-white text-foreground transition hover:bg-[#faf8f2]"
        : "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-border bg-white px-6 text-sm font-semibold text-foreground transition hover:bg-[#faf8f2]";

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(fullMessage);
      showToast("Share message copied.", "success");
      setOpen(false);
    } catch {
      showToast("Could not copy this message.", "error");
    }
  }

  function openPlatform(platform: SharePlatform) {
    const shareUrl = platform.buildUrl(fullMessage, url, title);
    window.open(shareUrl, "_blank", "noopener,noreferrer");
    setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        aria-label={`Share ${title}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`${base} ${className}`.trim()}
        onClick={() => setOpen(true)}
      >
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden
        >
          <circle cx="18" cy="5" r="2.5" />
          <circle cx="6" cy="12" r="2.5" />
          <circle cx="18" cy="19" r="2.5" />
          <path d="M8.4 13.2 15.6 17.3M15.6 6.7 8.4 10.8" strokeLinecap="round" />
        </svg>
        {variant === "icon" ? null : "Share"}
      </button>

      {open ? (
        <div className="fixed inset-0 z-[110] flex items-end justify-center p-4 sm:items-center">
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            aria-label="Dismiss share options"
            onClick={() => setOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="relative w-full max-w-md rounded-2xl bg-white p-5 shadow-xl ring-1 ring-border"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 id={titleId} className="text-lg font-semibold text-foreground">
                  Share listing
                </h2>
                <p className="mt-1 truncate text-sm text-muted">{title}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted transition hover:bg-[#f5f2ea] hover:text-foreground"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="mt-4 rounded-2xl bg-[#faf8f2] p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                Message preview
              </p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                {fullMessage}
              </p>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3">
              {platforms.map((platform) => (
                <button
                  key={platform.id}
                  type="button"
                  onClick={() => openPlatform(platform)}
                  className="flex flex-col items-center gap-2 rounded-2xl px-2 py-3 text-center transition hover:bg-[#faf8f2]"
                >
                  <span
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-full ${platform.color}`}
                  >
                    {platform.icon}
                  </span>
                  <span className="text-xs font-medium text-foreground">{platform.label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => void copyMessage()}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full border border-border bg-[#faf8f2] px-4 py-3 text-sm font-semibold text-foreground transition hover:bg-[#f3f0e8]"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden
              >
                <rect x="8" y="8" width="12" height="12" rx="2" />
                <path d="M6 16H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" strokeLinecap="round" />
              </svg>
              Copy message
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
