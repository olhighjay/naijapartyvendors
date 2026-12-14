/**
 * Public metadata grid (no phone/email — WhatsApp is via Contact button only).
 */
import { VendorShopDetailItem } from "@/components/admin/vendor-shop/VendorShopDetailItem";
import type { VendorShopDetail } from "@/types/vendor-shop";
import { formatVendorLocality, formatVendorPrice } from "@/utils/format";

export function VendorPublicDetails({
  vendor,
}: {
  vendor: Pick<
    VendorShopDetail,
    "state" | "lga" | "city" | "priceNote" | "minPrice" | "maxPrice" | "category"
  >;
}) {
  const locality = formatVendorLocality(vendor);
  const location = locality.toLowerCase().includes("nigeria")
    ? locality
    : `${locality}, Nigeria`;
  const price = formatVendorPrice(vendor) ?? "Price on request";

  return (
    <section
      aria-label="Listing details"
      className="grid grid-cols-1 gap-x-10 gap-y-6 border-t border-border/70 pt-6 sm:grid-cols-2"
    >
      <VendorShopDetailItem label="Contact" value="WhatsApp" />
      <VendorShopDetailItem label="Category" value={vendor.category.name} />
      <VendorShopDetailItem label="Location" value={location} />
      <VendorShopDetailItem label="Price" value={price} />
    </section>
  );
}
