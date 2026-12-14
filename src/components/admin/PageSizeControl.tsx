/**
 * Page-size select (10 / 20 / 50 / 100). Updates `pageSize` query param.
 */
"use client";

import { useRouter } from "next/navigation";
import {
  DEFAULT_PAGE_SIZE,
  PAGE_SIZE_OPTIONS,
  parsePageSize,
  type PageSizeOption,
} from "@/utils/pagination";

export function PageSizeControl({ pageSize }: { pageSize: number }) {
  const router = useRouter();
  const selectedSize = parsePageSize(pageSize);

  function setPageSize(nextSize: PageSizeOption) {
    if (nextSize === selectedSize) return;
    const url = new URL(window.location.href);
    if (nextSize === DEFAULT_PAGE_SIZE) url.searchParams.delete("pageSize");
    else url.searchParams.set("pageSize", String(nextSize));
    url.searchParams.delete("page");
    const qs = url.searchParams.toString();
    router.push(qs ? `${url.pathname}?${qs}` : url.pathname);
  }

  return (
    <label className="inline-flex items-center gap-2 text-xs text-muted sm:text-sm">
      <span className="whitespace-nowrap">Per page</span>
      <select
        value={selectedSize}
        onChange={(event) =>
          setPageSize(Number(event.target.value) as PageSizeOption)
        }
        className="h-8 rounded-md border border-border bg-white px-2 text-xs text-foreground outline-none ring-primary/30 focus:ring-2 sm:text-sm"
        aria-label="Results per page"
      >
        {PAGE_SIZE_OPTIONS.map((size) => (
          <option key={size} value={size}>
            {size}
          </option>
        ))}
      </select>
    </label>
  );
}
