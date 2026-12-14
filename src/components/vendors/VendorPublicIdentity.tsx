/**
 * Public vendor identity: name (+ logo). No email, no admin status badge.
 */
import type { VendorShopDetail } from "@/types/vendor-shop";

export function VendorPublicIdentity({
  vendor,
}: {
  vendor: Pick<VendorShopDetail, "businessName" | "logoPath">;
}) {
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
        <h1 className="font-display text-3xl font-semibold tracking-tight text-primary sm:text-4xl">
          {vendor.businessName}
        </h1>
      </div>
    </header>
  );
}
