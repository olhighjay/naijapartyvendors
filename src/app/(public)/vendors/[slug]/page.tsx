/**
 * Public customer vendor shop view — same layout as admin shop,
 * without email or moderation actions. Contact → WhatsApp.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VendorShopDescription } from "@/components/admin/vendor-shop/VendorShopDescription";
import { VendorShopMedia } from "@/components/admin/vendor-shop/VendorShopMedia";
import { VendorProfileTracker } from "@/components/analytics/VendorProfileTracker";
import { ContactVendorButton } from "@/components/vendors/ContactVendorButton";
import { ShareVendorButton } from "@/components/vendors/ShareVendorButton";
import { VendorPublicDetails } from "@/components/vendors/VendorPublicDetails";
import { VendorPublicIdentity } from "@/components/vendors/VendorPublicIdentity";
import { VendorPublicReviews } from "@/components/vendors/VendorPublicReviews";
import { recordProfileView } from "@/services/activity";
import { getPublicVendorBySlug } from "@/services/vendors";
import type { VendorShopDetail } from "@/types/vendor-shop";
import { resolveVendorBannerAndGallery } from "@/utils/vendor-media";
import { vendorSharePayload } from "@/utils/vendor-share";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const vendor = await getPublicVendorBySlug(slug);
  if (!vendor) {
    return {
      title: "Vendor not found",
      robots: { index: false, follow: false },
    };
  }

  const share = vendorSharePayload(vendor);
  const keywords = [
    vendor.businessName,
    vendor.category.name,
    vendor.city,
    vendor.state,
    "Nigeria",
    "party vendors",
    "event vendors",
  ].filter((value): value is string => Boolean(value?.trim()));

  return {
    title: share.title,
    description: share.description,
    keywords,
    alternates: { canonical: share.url },
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      locale: "en_NG",
      url: share.url,
      title: share.title,
      description: share.description,
      siteName: "Naija Party Vendors",
      images: [
        {
          url: share.imageUrl,
          alt: `${vendor.businessName} cover`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: share.title,
      description: share.description,
      images: [share.imageUrl],
    },
  };
}

function toPublicShopDetail(
  vendor: NonNullable<Awaited<ReturnType<typeof getPublicVendorBySlug>>>,
): VendorShopDetail {
  return {
    id: vendor.id,
    businessName: vendor.businessName,
    email: null,
    description: vendor.description,
    whatsappNumber: "",
    state: vendor.state,
    lga: vendor.lga,
    city: vendor.city,
    address: vendor.address,
    priceNote: vendor.priceNote,
    minPrice: vendor.minPrice,
    maxPrice: vendor.maxPrice,
    logoPath: vendor.logoPath,
    status: "APPROVED",
    emailVerifiedAt: null,
    whatsappVerifiedAt: null,
    ratingAverage: vendor.ratingAverage,
    ratingCount: vendor.ratingCount,
    category: { name: vendor.category.name },
    images: vendor.images.map((image) => ({
      id: image.id,
      storagePath: image.storagePath,
      altText: image.altText,
    })),
    videos: vendor.videos.map((video) => ({
      id: video.id,
      storagePath: video.storagePath,
      durationSeconds: video.durationSeconds,
    })),
    reviews: vendor.ratings.map((rating) => ({
      id: rating.id,
      reviewerName: rating.reviewer.name,
      score: rating.score,
      comment: rating.comment,
      status: rating.status,
      flagReason: rating.flagReason,
      createdAt: rating.createdAt.toISOString(),
    })),
  };
}

export default async function VendorProfilePage({ params }: PageProps) {
  const { slug } = await params;
  const vendorRecord = await getPublicVendorBySlug(slug);
  if (!vendorRecord) notFound();

  await recordProfileView(vendorRecord.id);

  const vendor = toPublicShopDetail(vendorRecord);
  const { banner, galleryImages } = resolveVendorBannerAndGallery(vendor.images);
  const share = vendorSharePayload(vendorRecord);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: vendorRecord.businessName,
    description: share.description,
    url: share.url,
    image: share.imageUrl,
    address: {
      "@type": "PostalAddress",
      streetAddress: vendorRecord.address || undefined,
      addressLocality: vendorRecord.city || vendorRecord.lga || undefined,
      addressRegion: vendorRecord.state || undefined,
      addressCountry: "NG",
    },
    ...(vendorRecord.ratingCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: Number(vendorRecord.ratingAverage.toFixed(1)),
            reviewCount: vendorRecord.ratingCount,
          },
        }
      : {}),
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <VendorProfileTracker vendorId={vendor.id} />

      <VendorShopMedia
        banner={banner}
        galleryImages={galleryImages}
        videos={vendor.videos}
        businessName={vendor.businessName}
        identity={<VendorPublicIdentity vendor={vendor} />}
        belowBanner={
          <>
            <VendorShopDescription description={vendor.description} />
            <VendorPublicDetails vendor={vendor} />
            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <ContactVendorButton vendorId={vendor.id} className="sm:flex-1" />
              <ShareVendorButton
                url={share.url}
                title={share.title}
                text={share.message}
                className="sm:flex-1"
              />
            </div>
            {/* Sticky mobile contact + share */}
            <div className="fixed inset-x-0 z-30 border-t border-border bg-surface/45 p-3 backdrop-blur-md lg:hidden" style={{ bottom: "var(--cookie-banner-height, 0px)" }}>
              <div className="flex gap-2">
                <ContactVendorButton vendorId={vendor.id} className="flex-1" />
                <ShareVendorButton
                  url={share.url}
                  title={share.title}
                  text={share.message}
                  variant="icon"
                />
              </div>
            </div>
          </>
        }
      />

      <div className="pb-[calc(5.5rem+var(--cookie-banner-height,0px))] lg:pb-0">
        <VendorPublicReviews
          vendorId={vendor.id}
          businessName={vendor.businessName}
          reviews={vendor.reviews}
          ratingAverage={vendor.ratingAverage}
          ratingCount={vendor.ratingCount}
        />
      </div>
    </main>
  );
}
