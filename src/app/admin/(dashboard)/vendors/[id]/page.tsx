/**
 * Admin vendor shop / product-style detail page.
 * Layout follows the design: identity + banner + description + details + actions
 * on the left; image gallery on the right; reviews below with “Load more”.
 *
 * Banner rule: first service image is the banner; remaining images fill the gallery.
 */
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ClearVendorMediaDraft } from "@/components/admin/ClearVendorMediaDraft";
import { VendorShopActions } from "@/components/admin/vendor-shop/VendorShopActions";
import { VendorShopContactDetails } from "@/components/admin/vendor-shop/VendorShopContactDetails";
import { VendorShopDescription } from "@/components/admin/vendor-shop/VendorShopDescription";
import { VendorShopIdentity } from "@/components/admin/vendor-shop/VendorShopIdentity";
import { VendorShopMedia } from "@/components/admin/vendor-shop/VendorShopMedia";
import { VendorShopReviews } from "@/components/admin/vendor-shop/VendorShopReviews";
import { ShareVendorButton } from "@/components/vendors/ShareVendorButton";
import { requirePermission } from "@/lib/auth";
import { getVendorById } from "@/services/vendors";
import type { VendorShopDetail } from "@/types/vendor-shop";
import { hasPermission } from "@/utils/admin-permissions";
import { resolveVendorBannerAndGallery } from "@/utils/vendor-media";
import { vendorSharePayload } from "@/utils/vendor-share";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ verificationResent?: string }>;
};

/** Map Prisma admin vendor + relations into a serializable shop DTO */
function toShopDetail(
  vendor: NonNullable<Awaited<ReturnType<typeof getVendorById>>>,
): VendorShopDetail {
  return {
    id: vendor.id,
    businessName: vendor.businessName,
    email: vendor.email,
    description: vendor.description,
    whatsappNumber: vendor.whatsappNumber,
    state: vendor.state,
    lga: vendor.lga,
    city: vendor.city,
    address: vendor.address,
    priceNote: vendor.priceNote,
    minPrice: vendor.minPrice,
    maxPrice: vendor.maxPrice,
    logoPath: vendor.logoPath,
    status: vendor.status,
    emailVerifiedAt: vendor.emailVerifiedAt?.toISOString() ?? null,
    whatsappVerifiedAt: vendor.whatsappVerifiedAt?.toISOString() ?? null,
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

async function VendorShopContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ verificationResent?: string }>;
}) {
  const admin = await requirePermission("vendors.read");
  const canWrite = hasPermission(admin.role, "vendors.write");
  const { id } = await params;
  const query = await searchParams;
  const vendorRecord = await getVendorById(id);
  if (!vendorRecord) notFound();

  const vendor = toShopDetail(vendorRecord);
  const { banner, galleryImages } = resolveVendorBannerAndGallery(vendor.images);
  const share =
    vendor.status === "APPROVED"
      ? vendorSharePayload({
          slug: vendorRecord.slug,
          businessName: vendorRecord.businessName,
          description: vendorRecord.description,
          email: vendorRecord.email,
          images: vendorRecord.images,
          logoPath: vendorRecord.logoPath,
        })
      : null;

  const resentChannel =
    query.verificationResent === "email" ? "email" : null;

  return (
    <main className="mx-auto max-w-6xl">
      <ClearVendorMediaDraft vendorId={vendor.id} />
      {resentChannel ? (
        <p className="mb-6 rounded-2xl bg-[#D0F1E180] px-4 py-3 text-sm text-[#027A48]">
          A new {resentChannel} verification link was sent.
        </p>
      ) : null}

      {vendorRecord.rejectionReason ? (
        <p className="mb-6 rounded-2xl bg-[#F9D1D380] px-4 py-3 text-sm text-[#B42318]">
          Rejection reason: {vendorRecord.rejectionReason}
        </p>
      ) : null}

      <VendorShopMedia
        banner={banner}
        galleryImages={galleryImages}
        videos={vendor.videos}
        businessName={vendor.businessName}
        identity={<VendorShopIdentity vendor={vendor} />}
        belowBanner={
          <>
            <VendorShopDescription description={vendor.description} />
            <VendorShopContactDetails vendor={vendor} />
            {canWrite ? (
              <VendorShopActions
                vendorId={vendor.id}
                businessName={vendor.businessName}
                status={vendor.status}
                emailVerifiedAt={vendor.emailVerifiedAt}
              />
            ) : null}
            {share && canWrite ? (
              <div className="pt-2">
                <ShareVendorButton
                  url={share.url}
                  title={share.title}
                  text={share.message}
                />
              </div>
            ) : null}
          </>
        }
      />

      <VendorShopReviews
        reviews={vendor.reviews}
        ratingAverage={vendor.ratingAverage}
        ratingCount={vendor.ratingCount}
      />

    </main>
  );
}

export default function AdminVendorShopPage({ params, searchParams }: PageProps) {
  return (
    <Suspense fallback={<p className="text-muted">Loading vendor…</p>}>
      <VendorShopContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
