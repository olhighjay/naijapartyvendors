/**
 * Wide hero / banner image for the vendor shop view.
 * Uses the first service image (see resolveVendorBannerAndGallery).
 */
import type { VendorShopImage } from "@/types/vendor-shop";

export function VendorShopBanner({
  banner,
  businessName,
  onOpen,
}: {
  banner: VendorShopImage | null;
  businessName: string;
  onOpen?: () => void;
}) {
  return (
    <div className="overflow-hidden rounded-[1.25rem] bg-[#ece8df] shadow-[0_12px_40px_-24px_rgba(29,82,69,0.45)] ring-1 ring-black/5">
      {banner ? (
        <button
          type="button"
          onClick={onOpen}
          className="block w-full cursor-zoom-in text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          aria-label={`View ${businessName} banner image`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={banner.storagePath}
            alt={banner.altText || `${businessName} banner`}
            className="aspect-[16/9] w-full object-cover sm:aspect-[2/1]"
          />
        </button>
      ) : (
        <div className="flex aspect-[16/9] w-full flex-col items-center justify-center gap-2 text-muted sm:aspect-[2/1]">
          <svg
            viewBox="0 0 24 24"
            className="h-10 w-10 opacity-50"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <circle cx="8.5" cy="10" r="1.5" />
            <path d="m21 16-4.5-4.5L9 19" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="text-sm">No banner image yet</span>
        </div>
      )}
    </div>
  );
}
