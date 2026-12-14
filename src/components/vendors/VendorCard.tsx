import Link from "next/link";
import { StarRating } from "@/components/ui/StarRating";
import type { VendorCardData } from "@/types/vendor-card";
import { formatRating, formatVendorLocality, formatVendorPrice, truncate } from "@/utils/format";

export type { VendorCardData };

export function VendorCard({ vendor }: { vendor: VendorCardData }) {
  const image = vendor.images[0];
  const priceLabel = formatVendorPrice(vendor);

  return (
    <Link
      href={`/vendors/${vendor.slug}`}
      className="group block h-full overflow-hidden rounded-2xl bg-surface shadow-sm ring-1 ring-border transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="relative aspect-[4/3] bg-admin-sidebar">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image.storagePath}
            alt={image.altText || vendor.businessName}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div
            className="flex h-full flex-col items-center justify-center gap-1 text-muted"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-8 w-8 text-muted"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              aria-hidden="true"
            >
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <circle cx="8.5" cy="10" r="1.5" />
              <path d="m21 16-4.5-4.5L9 19" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="text-xs">No photo yet</span>
          </div>
        )}
        <span className="absolute left-3 top-3 max-w-[calc(100%-1.5rem)] truncate rounded-full bg-surface/95 px-2.5 py-1 text-xs font-medium text-primary">
          {vendor.category.name}
        </span>
      </div>
      <div className="space-y-2 p-4">
        <div className="flex items-start gap-3">
          {vendor.logoPath ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={vendor.logoPath}
              alt=""
              className="mt-0.5 h-10 w-10 shrink-0 rounded-md object-cover ring-1 ring-border"
            />
          ) : null}
          <h3 className="text-lg font-semibold text-foreground group-hover:text-primary">
            {vendor.businessName}
          </h3>
        </div>
        <p className="text-sm text-muted">{formatVendorLocality(vendor)}</p>
        <div className="flex items-center gap-2">
          <StarRating value={vendor.ratingAverage} size="sm" />
          <span className="text-sm text-muted">
            {vendor.ratingCount > 0
              ? `${formatRating(vendor.ratingAverage)} (${vendor.ratingCount})`
              : "No ratings yet"}
          </span>
        </div>
        <p className="text-sm text-foreground/80">
          {truncate(vendor.description, 110)}
        </p>
        {priceLabel ? (
          <p className="text-sm font-medium text-primary">{priceLabel}</p>
        ) : null}
      </div>
    </Link>
  );
}
