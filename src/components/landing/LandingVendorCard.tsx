import Link from "next/link";
import { StarRating } from "@/components/ui/StarRating";
import type { PublicVendorCard } from "@/services/vendors";
import {
  formatNaira,
  formatRating,
  formatVendorPrice,
} from "@/utils/format";

function badgeFor(vendor: PublicVendorCard): string | null {
  if (vendor.ratingAverage >= 4.5 && vendor.ratingCount >= 2) return "Top rated";
  if (vendor.viewCount >= 50) return "Trending";
  if (vendor.ratingCount > 0) return "Top rated";
  return "Trending";
}

function fromPrice(vendor: PublicVendorCard): string | null {
  if (vendor.minPrice != null) return `From ${formatNaira(vendor.minPrice)}`;
  const note = formatVendorPrice(vendor);
  if (note?.toLowerCase().startsWith("from")) return note;
  return note;
}

export function LandingVendorCard({ vendor }: { vendor: PublicVendorCard }) {
  const image = vendor.images[0];
  const badge = badgeFor(vendor);
  const price = fromPrice(vendor);
  const location = [vendor.state, "Nigeria"].filter(Boolean).join(", ");

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl bg-surface shadow-sm ring-1 ring-border">
      <div className="relative aspect-[5/4] overflow-hidden bg-admin-sidebar">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image.storagePath}
            alt={image.altText || vendor.businessName}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted">
            No photo yet
          </div>
        )}
        {badge ? (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-foreground shadow-sm">
            {badge}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-xl font-semibold text-foreground">
          {vendor.businessName}
        </h3>
        <p className="mt-1 text-sm text-muted">{vendor.category.name}</p>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4 shrink-0 text-primary"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden
          >
            <path
              d="M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11Z"
              strokeLinejoin="round"
            />
            <circle cx="12" cy="10" r="2.2" />
          </svg>
          {location}
        </p>

        <div className="mt-3 flex items-center gap-2">
          <StarRating value={vendor.ratingAverage} size="sm" />
          <span className="text-sm font-medium text-foreground">
            {vendor.ratingCount > 0
              ? formatRating(vendor.ratingAverage)
              : "New"}
          </span>
        </div>

        {price ? (
          <p className="mt-3 text-sm font-semibold text-foreground">{price}</p>
        ) : (
          <p className="mt-3 text-sm text-muted">Price on request</p>
        )}

        <div className="mt-auto pt-4">
          <Link
            href={`/vendors/${vendor.slug}`}
            className="inline-flex min-h-10 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
          >
            Explore
          </Link>
        </div>
      </div>
    </article>
  );
}
