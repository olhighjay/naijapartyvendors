/**
 * Right-column portfolio gallery (images after the banner).
 * Renders a soft 2-column grid; empty slots stay as muted placeholders so the
 * layout still matches the design when few photos are uploaded.
 */
import type { VendorShopImage } from "@/types/vendor-shop";

const MINIMUM_PLACEHOLDERS = 6;

export function VendorShopGallery({
  images,
  businessName,
  onOpenImage,
}: {
  images: VendorShopImage[];
  businessName: string;
  onOpenImage?: (index: number) => void;
}) {
  const placeholderCount = Math.max(0, MINIMUM_PLACEHOLDERS - images.length);

  return (
    <aside
      aria-label="Service gallery"
      className={`w-full lg:sticky lg:top-4 lg:max-w-[240px] xl:max-w-[260px] ${
        images.length === 0 ? "hidden lg:block" : ""
      }`}
    >
      {/* Mobile / tablet: horizontal strip so photos sit in a row, not a tall stack. */}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden">
        {images.map((image, index) => (
          <button
            key={image.id}
            type="button"
            onClick={() => onOpenImage?.(index)}
            className="relative h-28 w-28 shrink-0 cursor-zoom-in overflow-hidden rounded-xl text-left shadow-sm ring-1 ring-black/5 transition hover:ring-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-32 sm:w-32"
            aria-label={`View ${businessName} photo ${index + 1}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={image.storagePath}
              alt={image.altText || `${businessName} photo ${index + 1}`}
              className="h-full w-full object-cover"
            />
          </button>
        ))}
      </div>

      {/* Desktop: 2-column masonry beside the listing. */}
      <div className="hidden columns-2 gap-2 space-y-2 lg:block">
        {images.map((image, index) => (
          <button
            key={image.id}
            type="button"
            onClick={() => onOpenImage?.(index)}
            className="block w-full break-inside-avoid cursor-zoom-in overflow-hidden rounded-xl text-left shadow-sm ring-1 ring-black/5 transition hover:ring-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label={`View ${businessName} photo ${index + 1}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={image.storagePath}
              alt={image.altText || `${businessName} photo ${index + 1}`}
              className="w-full object-cover"
              style={{ aspectRatio: index % 3 === 0 ? "1 / 1.1" : "1 / 1" }}
            />
          </button>
        ))}
        {Array.from({ length: placeholderCount }).map((_, index) => (
          <div
            key={`placeholder-${index}`}
            className="w-full break-inside-avoid rounded-xl bg-[#ece8df]/80 ring-1 ring-black/[0.03]"
            style={{ aspectRatio: index % 2 === 0 ? "1 / 1" : "1 / 1.1" }}
            aria-hidden="true"
          />
        ))}
      </div>
    </aside>
  );
}
