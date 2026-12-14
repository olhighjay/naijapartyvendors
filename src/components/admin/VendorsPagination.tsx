/**
 * Shared pagination footer for admin list views (vendors, ratings, categories).
 */
"use client";

import { useRouter } from "next/navigation";
import { PageSizeControl } from "@/components/admin/PageSizeControl";

export function VendorsPagination({
  page,
  pageSize,
  total,
}: {
  page: number;
  pageSize: number;
  total: number;
}) {
  const router = useRouter();
  const rangeStart = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = Math.min(page * pageSize, total);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  function goToPage(nextPage: number) {
    const url = new URL(window.location.href);
    if (nextPage <= 1) url.searchParams.delete("page");
    else url.searchParams.set("page", String(nextPage));
    const qs = url.searchParams.toString();
    router.push(qs ? `${url.pathname}?${qs}` : url.pathname);
  }

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-muted sm:text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-foreground/80">
          Showing {rangeStart}–{rangeEnd} of {total} results
        </p>
        <PageSizeControl pageSize={pageSize} />
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => goToPage(page - 1)}
          className="flex h-8 w-8 items-center justify-center rounded-md ring-1 ring-border transition hover:bg-[#faf8f2] disabled:opacity-40"
          aria-label="Previous page"
        >
          ‹
        </button>
        <span className="flex h-8 min-w-8 items-center justify-center rounded-md bg-primary px-2 text-xs font-semibold text-primary-foreground">
          {page}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => goToPage(page + 1)}
          className="flex h-8 w-8 items-center justify-center rounded-md ring-1 ring-border transition hover:bg-[#faf8f2] disabled:opacity-40"
          aria-label="Next page"
        >
          ›
        </button>
      </div>
    </div>
  );
}
