/**
 * Wraps admin vendor shop media with a shared gallery viewer.
 * Layout: left column (identity → banner → rest) + right gallery.
 */
"use client";

import { useState, type ReactNode } from "react";
import { VendorShopBanner } from "@/components/admin/vendor-shop/VendorShopBanner";
import { VendorShopGallery } from "@/components/admin/vendor-shop/VendorShopGallery";
import { VendorShopVideos } from "@/components/admin/vendor-shop/VendorShopVideos";
import { ImageGalleryViewer } from "@/components/ui/ImageGalleryViewer";
import type { VendorShopImage, VendorShopVideo } from "@/types/vendor-shop";

export function VendorShopMedia({
  banner,
  galleryImages,
  videos = [],
  businessName,
  identity,
  belowBanner,
}: {
  banner: VendorShopImage | null;
  galleryImages: VendorShopImage[];
  videos?: VendorShopVideo[];
  businessName: string;
  identity: ReactNode;
  belowBanner: ReactNode;
}) {
  const allImages = banner ? [banner, ...galleryImages] : galleryImages;
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  function openAt(index: number) {
    if (allImages.length === 0) return;
    setViewerIndex(index);
  }

  return (
    <>
      <div className="grid min-w-0 grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.55fr)] lg:gap-10 xl:gap-12">
        <div className="min-w-0 space-y-8">
          {identity}
          <VendorShopBanner
            banner={banner}
            businessName={businessName}
            onOpen={() => openAt(0)}
          />
          <VendorShopVideos videos={videos} businessName={businessName} />
          {belowBanner}
        </div>

        <VendorShopGallery
          images={galleryImages}
          businessName={businessName}
          onOpenImage={(galleryIndex) =>
            openAt(banner ? galleryIndex + 1 : galleryIndex)
          }
        />
      </div>

      <ImageGalleryViewer
        images={allImages}
        index={viewerIndex}
        onClose={() => setViewerIndex(null)}
        onChangeIndex={setViewerIndex}
        label={businessName}
      />
    </>
  );
}
