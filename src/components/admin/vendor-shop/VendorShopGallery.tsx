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
      className="mx-auto w-full max-w-[280px] lg:sticky lg:top-4 lg:mx-0 lg:max-w-[240px] xl:max-w-[260px]"
    >
      <div className="columns-2 gap-2 space-y-2">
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
