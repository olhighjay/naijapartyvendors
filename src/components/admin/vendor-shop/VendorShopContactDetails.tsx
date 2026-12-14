/**
 * 2×2 metadata grid: phone, category, location, price (matches design labels).
 */
import { VendorShopDetailItem } from "@/components/admin/vendor-shop/VendorShopDetailItem";
import type { VendorShopDetail } from "@/types/vendor-shop";
import { formatVendorLocality, formatVendorPrice } from "@/utils/format";
import { formatWhatsAppDisplay } from "@/utils/phone";

export function VendorShopContactDetails({ vendor }: { vendor: VendorShopDetail }) {
  const locality = formatVendorLocality(vendor);
  const location = locality.toLowerCase().includes("nigeria")
    ? locality
    : `${locality}, Nigeria`;
  const price = formatVendorPrice(vendor) ?? "Not set";

  return (
    <section
      aria-label="Contact and listing details"
      className="grid grid-cols-1 gap-x-10 gap-y-6 border-t border-border/70 pt-6 sm:grid-cols-2"
    >
      <VendorShopDetailItem
        label="WhatsApp Number"
        value={formatWhatsAppDisplay(vendor.whatsappNumber)}
      />
      <VendorShopDetailItem label="Category" value={vendor.category.name} />
      <VendorShopDetailItem label="Location" value={location} />
      <VendorShopDetailItem label="Price" value={price} />
    </section>
  );
}
