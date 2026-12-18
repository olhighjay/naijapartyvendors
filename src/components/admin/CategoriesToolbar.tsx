/**
 * Search / filter / export controls above the admin categories table.
 */
"use client";

import { useState } from "react";

export function CategoriesToolbar({
  params,
  categoriesForExport,
  canExport = true,
}: {
  params: {
    search?: string;
    status?: string;
  };
  categoriesForExport: Array<{
    sn: number;
    name: string;
    description: string;
    brandNumber: number;
    status: string;
    slug: string;
  }>;
  canExport?: boolean;
}) {
  const [filtersOpen, setFiltersOpen] = useState(Boolean(params.status));

  function exportCsv() {
    if (!canExport) return;
    const header = ["S/N", "Category", "Description", "Brand Number", "Status", "Slug"];
    const lines = categoriesForExport.map((row) =>
      [row.sn, row.name, row.description, row.brandNumber, row.status, row.slug]
        .map((value) => `"${String(value).replaceAll('"', '""')}"`)
        .join(","),
    );
    const blob = new Blob([[header.join(","), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "categories.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mt-5 space-y-3">
      <form method="get" className="flex flex-wrap items-center gap-3">
        <label className="relative w-full max-w-[260px]">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[#9a94a8]">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="11" cy="11" r="6.5" />
              <path d="m16 16 4 4" strokeLinecap="round" />
            </svg>
          </span>
          <input
            name="search"
            defaultValue={params.search ?? ""}
            placeholder="Search"
            className="h-10 w-full rounded-lg border border-border bg-white py-2 pr-3 pl-9 text-sm outline-none transition focus:border-primary"
          />
        </label>

        <button
          type="button"
          onClick={() => setFiltersOpen((open) => !open)}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-white px-3 text-sm font-medium text-foreground transition hover:bg-[#faf8f2]"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" />
          </svg>
          Filter
        </button>

        <button
          type="submit"
          className="inline-flex h-10 items-center rounded-lg border border-border bg-white px-3 text-sm font-medium text-foreground transition hover:bg-[#faf8f2]"
        >
          Apply
        </button>

        {canExport ? (
          <div className="ml-auto">
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
            >
              Export Data
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path
                  d="M14 3h7v7M10 14 21 3M21 14v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        ) : null}

        {filtersOpen ? (
          <div className="w-full max-w-xs rounded-xl bg-[#faf8f2] p-3">
            <select
              name="status"
              defaultValue={params.status ?? ""}
              className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm"
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Deactivated</option>
            </select>
          </div>
        ) : (
          <input type="hidden" name="status" value={params.status ?? ""} />
        )}
      </form>
    </div>
  );
}
