/**
 * Top-of-shop identity: logo, business name, email, and process status badge.
 */
import { Badge } from "@/components/ui/Badge";
import type { VendorShopDetail } from "@/types/vendor-shop";

export function VendorShopIdentity({ vendor }: { vendor: VendorShopDetail }) {
  return (
    <header className="flex flex-wrap items-start gap-4">
      {vendor.logoPath ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={vendor.logoPath}
          alt=""
          className="h-16 w-16 shrink-0 rounded-2xl object-cover shadow-sm ring-1 ring-border"
        />
      ) : (
        <div
          className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#f3f0e8] text-lg font-semibold text-primary ring-1 ring-border"
          aria-hidden="true"
        >
          {vendor.businessName.trim().charAt(0).toUpperCase() || "V"}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-primary sm:text-4xl">
            {vendor.businessName}
          </h1>
          <Badge
            status={vendor.status}
            vendor={{
              status: vendor.status,
              emailVerifiedAt: vendor.emailVerifiedAt,
              whatsappVerifiedAt: vendor.whatsappVerifiedAt,
            }}
          />
        </div>
        <p className="mt-1.5 text-sm text-muted sm:text-base">
          {vendor.email?.trim() || "No email on file"}
        </p>
      </div>
    </header>
  );
}
