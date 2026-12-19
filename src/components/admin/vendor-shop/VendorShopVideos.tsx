/**
 * Short promo videos on the vendor shop (admin + public).
 */
import type { VendorShopVideo } from "@/types/vendor-shop";

export function VendorShopVideos({
  videos,
  businessName,
}: {
  videos: VendorShopVideo[];
  businessName: string;
}) {
  if (videos.length === 0) return null;

  return (
    <section aria-label="Short videos" className="space-y-3">
      <h2 className="font-display text-lg font-semibold">Videos</h2>
      <ul className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
        {videos.map((video, index) => (
          <li key={video.id} className="min-w-0 overflow-hidden rounded-xl ring-1 ring-border">
            <video
              src={video.storagePath}
              className="aspect-video w-full bg-black object-contain"
              controls
              playsInline
              preload="metadata"
              aria-label={`${businessName} video ${index + 1}`}
            />
            <p className="px-3 py-1.5 text-xs text-muted">
              {video.durationSeconds.toFixed(1).replace(/\.0$/, "")}s
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
