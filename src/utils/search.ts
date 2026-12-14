/** Directory search/filter helpers — implemented in a later phase. */
export type VendorSearchParams = {
  keyword?: string;
  categorySlug?: string;
  state?: string;
  city?: string;
  sort?: "newest" | "highest_rated" | "most_viewed";
};
