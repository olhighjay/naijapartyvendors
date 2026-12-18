"use client";

import { useState } from "react";
import { VendorsViewToggle } from "@/components/admin/VendorsViewToggle";
import type { VendorsViewMode } from "@/types/vendors-view";
import { NIGERIAN_STATES } from "@/utils/nigeria";
import { DEFAULT_PAGE_SIZE, parsePageSize } from "@/utils/pagination";
import { VENDOR_PROCESS_FILTERS } from "@/utils/vendor-status";

type CategoryOption = { id: string; name: string };

export function VendorsToolbar({
  categories,
  params,
  view,
  vendorsForExport,
  canExport = true,
}: {
  categories: CategoryOption[];
  params: {
    search?: string;
    status?: string;
    categoryId?: string;
    state?: string;
    pageSize?: string;
  };
  view: VendorsViewMode;
  vendorsForExport: Array<{
    sn: number;
    contactName: string;
    businessName: string;
    description: string;
    state: string;
    clicks: number;
    category: string;
    status: string;
  }>;
  canExport?: boolean;
}) {
  const [filtersOpen, setFiltersOpen] = useState(
    Boolean(params.status || params.categoryId || params.state),
  );
  const pageSize = parsePageSize(params.pageSize);

  function exportCsv() {
    if (!canExport) return;
    const header = [
      "S/N",
      "Contact Name",
      "Brand Name",
      "Brand Description",
      "State",
      "Clicks",
      "Category",
      "Status",
    ];
    const lines = vendorsForExport.map((row) =>
      [
        row.sn,
        row.contactName,
        row.businessName,
        row.description.replaceAll('"', '""'),
        row.state,
        row.clicks,
        row.category,
        row.status,
      ]
        .map((value) => `"${String(value)}"`)
        .join(","),
    );
    const blob = new Blob([[header.join(","), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "vendors.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mt-5 space-y-3">
      <form method="get" className="flex flex-wrap items-center gap-3">
        <label className="relative w-full sm:max-w-[260px]">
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
          onClick={() => setFiltersOpen((v) => !v)}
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
        {/* Preserve layout + page size when applying search/filters */}
        {view === "grid" ? <input type="hidden" name="view" value="grid" /> : null}
        {pageSize !== DEFAULT_PAGE_SIZE ? (
          <input type="hidden" name="pageSize" value={pageSize} />
        ) : null}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <VendorsViewToggle view={view} />
          {canExport ? (
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
            >
              Export Data
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M14 3h7v7M10 14 21 3M21 14v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          ) : null}
        </div>

        {filtersOpen ? (
          <div className="grid w-full gap-3 rounded-xl bg-[#faf8f2] p-3 sm:grid-cols-3">
            <select
              name="status"
              defaultValue={params.status ?? ""}
              className="h-10 rounded-lg border border-border bg-white px-3 text-sm"
            >
              <option value="">All statuses</option>
              {VENDOR_PROCESS_FILTERS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <select
              name="categoryId"
              defaultValue={params.categoryId ?? ""}
              className="h-10 rounded-lg border border-border bg-white px-3 text-sm"
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              name="state"
              defaultValue={params.state ?? ""}
              className="h-10 rounded-lg border border-border bg-white px-3 text-sm"
            >
              <option value="">All states</option>
              {NIGERIAN_STATES.map((state) => (
                <option key={state} value={state}>
                  {state}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <>
            <input type="hidden" name="status" value={params.status ?? ""} />
            <input type="hidden" name="categoryId" value={params.categoryId ?? ""} />
            <input type="hidden" name="state" value={params.state ?? ""} />
          </>
        )}
      </form>
    </div>
  );
}
