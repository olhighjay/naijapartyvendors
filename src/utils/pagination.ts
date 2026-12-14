/** Allowed admin list page sizes. */
export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;

export type PageSizeOption = (typeof PAGE_SIZE_OPTIONS)[number];

export const DEFAULT_PAGE_SIZE: PageSizeOption = 10;

/** Parse a query/pageSize value into an allowed option (default 10). */
export function parsePageSize(value: string | number | undefined | null): PageSizeOption {
  const n = typeof value === "number" ? value : Number(value);
  if (PAGE_SIZE_OPTIONS.includes(n as PageSizeOption)) {
    return n as PageSizeOption;
  }
  return DEFAULT_PAGE_SIZE;
}
