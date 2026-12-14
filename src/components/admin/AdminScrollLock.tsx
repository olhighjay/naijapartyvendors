/**
 * Keep the admin shell pinned to the viewport.
 * Focus/scrollIntoView on long forms can scroll overflow ancestors (even
 * overflow:hidden) and drag sidebar/header off-screen.
 */
"use client";

import { useEffect } from "react";

export function AdminScrollLock() {
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const shell = document.querySelector(".admin-shell") as HTMLElement | null;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    window.scrollTo(0, 0);
    if (shell) shell.scrollTop = 0;

    const keepPinned = () => {
      if (window.scrollX !== 0 || window.scrollY !== 0) window.scrollTo(0, 0);
      if (shell && shell.scrollTop !== 0) shell.scrollTop = 0;
    };

    window.addEventListener("scroll", keepPinned, { passive: true });
    shell?.addEventListener("scroll", keepPinned, { passive: true });
    return () => {
      window.removeEventListener("scroll", keepPinned);
      shell?.removeEventListener("scroll", keepPinned);
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
    };
  }, []);

  return null;
}
