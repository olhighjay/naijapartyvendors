/**
 * Public vendor profile images with lightbox viewer.
 */
"use client";

import { useState } from "react";
import { ImageGalleryViewer } from "@/components/ui/ImageGalleryViewer";

type Image = {
  id: string;
  storagePath: string;
  altText: string;
};

export function VendorPublicGallery({
  images,
  businessName,
}: {
  images: Image[];
  businessName: string;
}) {
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  if (images.length === 0) {
    return (
      <div className="overflow-hidden rounded-2xl bg-admin-sidebar">
        <div className="flex aspect-[16/10] items-center justify-center text-muted">
          No photo yet
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="overflow-hidden rounded-2xl bg-admin-sidebar">
        <button
          type="button"
          onClick={() => setViewerIndex(0)}
          className="block w-full cursor-zoom-in text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-label={`View ${businessName} photo 1`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={images[0]!.storagePath}
            alt={images[0]!.altText || businessName}
            className="aspect-[16/10] w-full object-cover"
          />
        </button>
      </div>
      {images.length > 1 ? (
        <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
          {images.slice(1).map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setViewerIndex(index + 1)}
              className="cursor-zoom-in overflow-hidden rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-label={`View ${businessName} photo ${index + 2}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image.storagePath}
                alt={image.altText || businessName}
                className="aspect-square object-cover"
              />
            </button>
          ))}
        </div>
      ) : null}

      <ImageGalleryViewer
        images={images}
        index={viewerIndex}
        onClose={() => setViewerIndex(null)}
        onChangeIndex={setViewerIndex}
        label={businessName}
      />
    </>
  );
}
