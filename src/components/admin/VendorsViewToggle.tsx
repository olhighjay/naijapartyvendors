/**
 * List ↔ grid switcher for the admin vendors directory.
 * Updates the `view` query param while keeping search/filters/page.
 */
"use client";

import { useRouter } from "next/navigation";
import type { VendorsViewMode } from "@/types/vendors-view";

export function VendorsViewToggle({ view }: { view: VendorsViewMode }) {
  const router = useRouter();

  function setView(nextView: VendorsViewMode) {
    const url = new URL(window.location.href);
    if (nextView === "list") url.searchParams.delete("view");
    else url.searchParams.set("view", nextView);
    // Reset to page 1 when switching layout so empty pages feel less odd
    url.searchParams.delete("page");
    const query = url.searchParams.toString();
    router.push(query ? `${url.pathname}?${query}` : url.pathname);
  }

  return (
    <div
      className="inline-flex h-9 items-center rounded-lg border border-border bg-white p-0.5"
      role="group"
      aria-label="Vendors layout"
    >
      <button
        type="button"
        onClick={() => setView("list")}
        className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition ${
          view === "list"
            ? "bg-primary text-primary-foreground"
            : "text-muted hover:text-foreground"
        }`}
        aria-pressed={view === "list"}
      >
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
        </svg>
        List
      </button>
      <button
        type="button"
        onClick={() => setView("grid")}
        className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition ${
          view === "grid"
            ? "bg-primary text-primary-foreground"
            : "text-muted hover:text-foreground"
        }`}
        aria-pressed={view === "grid"}
      >
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="4" y="4" width="7" height="7" rx="1.2" />
          <rect x="13" y="4" width="7" height="7" rx="1.2" />
          <rect x="4" y="13" width="7" height="7" rx="1.2" />
          <rect x="13" y="13" width="7" height="7" rx="1.2" />
        </svg>
        Grid
      </button>
    </div>
  );
}
