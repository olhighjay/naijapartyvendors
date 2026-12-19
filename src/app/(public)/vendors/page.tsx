import type { Metadata } from "next";
import Link from "next/link";
import { LandingHeroSearch } from "@/components/landing/LandingHeroSearch";
import { VendorCard } from "@/components/vendors/VendorCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { listActiveCategories } from "@/services/categories";
import {
  getPublicMinPriceBounds,
  searchPublicVendors,
} from "@/services/vendors";
import { clampPrice, parsePriceBound } from "@/utils/search";

export const metadata: Metadata = {
  title: "Browse vendors",
  description:
    "Search approved party and event vendors across Nigeria by service, state, and city.",
  alternates: { canonical: "/vendors" },
};

type VendorsPageProps = {
  searchParams: Promise<{
    q?: string;
    category?: string;
    state?: string;
    city?: string;
    sort?: string;
    page?: string;
    near?: string;
    lat?: string;
    lng?: string;
    minPrice?: string;
    maxPrice?: string;
  }>;
};

function parseNear(params: {
  near?: string;
  lat?: string;
  lng?: string;
}): { lat: number; lng: number } | undefined {
  if (params.near !== "1") return undefined;
  const lat = Number(params.lat);
  const lng = Number(params.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return undefined;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return undefined;
  return { lat, lng };
}

export default async function VendorsPage({ searchParams }: VendorsPageProps) {
  const params = await searchParams;
  const near = parseNear(params);
  const sort =
    params.sort === "highest_rated" || params.sort === "most_viewed"
      ? params.sort
      : "newest";
  const page = Number(params.page ?? "1") || 1;
  const priceBounds = await getPublicMinPriceBounds();
  const parsedMin = parsePriceBound(params.minPrice);
  const parsedMax = parsePriceBound(params.maxPrice);
  const clampedMin =
    parsedMin != null ? clampPrice(parsedMin, priceBounds) : undefined;
  const clampedMax =
    parsedMax != null ? clampPrice(parsedMax, priceBounds) : undefined;
  const minPrice =
    clampedMin != null && clampedMin > priceBounds.min ? clampedMin : undefined;
  const maxPrice =
    clampedMax != null && clampedMax < priceBounds.max ? clampedMax : undefined;

  const [categories, result] = await Promise.all([
    listActiveCategories(),
    searchPublicVendors({
      keyword: params.q,
      categorySlug: params.category,
      state: near ? undefined : params.state,
      city: near ? undefined : params.city,
      sort,
      page,
      near,
      minPrice,
      maxPrice,
    }),
  ]);

  const categoryOptions = categories.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
  }));

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl font-medium text-primary sm:text-4xl">
        Vendors
      </h1>

      <div className="mt-8">
        <LandingHeroSearch
          softNavigate
          showKeyword={false}
          priceBounds={priceBounds}
          categories={categoryOptions}
          defaults={{
            q: params.q,
            category: params.category,
            state: near ? undefined : params.state,
            city: near ? undefined : params.city,
            sort: near ? undefined : sort,
            near: Boolean(near),
            lat: near ? String(near.lat) : undefined,
            lng: near ? String(near.lng) : undefined,
            minPrice: minPrice != null ? String(minPrice) : undefined,
            maxPrice: maxPrice != null ? String(maxPrice) : undefined,
          }}
        />
      </div>

      <div id="vendor-results" className="scroll-mt-28">
        <p className="mt-6 text-sm text-muted">{result.total} vendors found</p>

        {result.items.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              variant="search"
              title="No vendors matched these filters"
              description="Try a different search, state, or category — or clear filters to browse everyone."
              // action={
              //   <Link
              //     href="/vendors"
              //     className="text-sm font-semibold text-primary underline"
              //   >
              //     Clear filters
              //   </Link>
              // }
            />
          </div>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {result.items.map((vendor) => (
              <VendorCard key={vendor.id} vendor={vendor} />
            ))}
          </div>
        )}

        {result.totalPages > 1 ? (
          <div className="mt-10 flex items-center justify-center gap-3">
            {page > 1 ? (
              <Link
                href={`/vendors?${new URLSearchParams({
                  ...Object.fromEntries(
                    Object.entries(params).filter(
                      (entry): entry is [string, string] => Boolean(entry[1]),
                    ),
                  ),
                  page: String(page - 1),
                }).toString()}`}
                className="rounded-full border border-border px-4 py-2 text-sm"
              >
                Previous
              </Link>
            ) : null}
            <span className="text-sm text-muted">
              Page {result.page} of {result.totalPages}
            </span>
            {page < result.totalPages ? (
              <Link
                href={`/vendors?${new URLSearchParams({
                  ...Object.fromEntries(
                    Object.entries(params).filter(
                      (entry): entry is [string, string] => Boolean(entry[1]),
                    ),
                  ),
                  page: String(page + 1),
                }).toString()}`}
                className="rounded-full border border-border px-4 py-2 text-sm"
              >
                Next
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>
    </main>
  );
}
