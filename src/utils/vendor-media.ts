/**
 * Resolve which image is the banner vs the gallery for a vendor shop page.
 *
 * There is no separate “banner” column yet: the first service image is the banner.
 * Remaining images fill the right-hand gallery.
 */

export type VendorMediaImage = {
  id: string;
  storagePath: string;
  altText: string;
};

/**
 * @param images - Ordered VendorImage list (sortOrder ascending)
 * @returns banner (or null) and galleryImages (may be empty)
 */
export function resolveVendorBannerAndGallery(images: VendorMediaImage[]): {
  banner: VendorMediaImage | null;
  galleryImages: VendorMediaImage[];
} {
  if (images.length === 0) {
    return { banner: null, galleryImages: [] };
  }
  const [banner, ...galleryImages] = images;
  return { banner: banner ?? null, galleryImages };
}
