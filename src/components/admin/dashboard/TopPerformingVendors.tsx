import Link from "next/link";
import { VendorLogoAvatar } from "@/components/admin/VendorLogoAvatar";
import { StarRating } from "@/components/ui/StarRating";

type Vendor = {
  id: string;
  businessName: string;
  logoPath: string | null;
  ratingAverage: number;
  whatsappClicks: number;
};

export function TopPerformingVendors({ vendors }: { vendors: Vendor[] }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-[0_1px_3px_rgba(16,24,40,0.06)] ring-1 ring-border/80 sm:p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#eef6f3] text-primary">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path
              d="M12 3l2.2 4.5 5 .7-3.6 3.5.9 5L12 14.8 7.5 16.7l.9-5L4.8 8.2l5-.7L12 3z"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div className="min-w-0">
          <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-foreground sm:text-sm">
            Top performing vendors
          </h2>
          <p className="mt-1 text-xs text-muted">
            According to whatsapp clicks in the last 30 days
          </p>
        </div>
      </div>

      {vendors.length === 0 ? (
        <p className="mt-6 text-sm text-muted">No WhatsApp clicks in the last 30 days.</p>
      ) : (
        <ul className="mt-5 divide-y divide-border/70">
          {vendors.map((vendor) => (
            <li
              key={vendor.id}
              className="flex items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
            >
              <Link
                href={`/admin/vendors/${vendor.id}`}
                className="flex min-w-0 items-center gap-3 hover:underline"
              >
                <VendorLogoAvatar
                  businessName={vendor.businessName}
                  logoPath={vendor.logoPath}
                  size="md"
                  className="rounded-full"
                />
                <span className="truncate text-sm font-medium text-foreground">
                  {vendor.businessName}
                </span>
              </Link>
              <div className="flex shrink-0 items-center gap-2">
                <StarRating value={vendor.ratingAverage} size="sm" />
                <span className="min-w-[2rem] text-right text-sm tabular-nums text-muted">
                  {vendor.ratingAverage.toFixed(1)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
