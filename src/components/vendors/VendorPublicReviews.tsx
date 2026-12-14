/**
 * Public reviews block + “Leave a review” modal trigger.
 */
"use client";

import { useState } from "react";
import { VendorShopReviews } from "@/components/admin/vendor-shop/VendorShopReviews";
import { LeaveReviewDialog } from "@/components/vendors/LeaveReviewDialog";
import type { VendorShopReview } from "@/types/vendor-shop";

export function VendorPublicReviews({
  vendorId,
  businessName,
  reviews,
  ratingAverage,
  ratingCount,
}: {
  vendorId: string;
  businessName: string;
  reviews: VendorShopReview[];
  ratingAverage: number;
  ratingCount: number;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <VendorShopReviews
        reviews={reviews}
        ratingAverage={ratingAverage}
        ratingCount={ratingCount}
        headerAction={
          <button
            type="button"
            className="inline-flex h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
            onClick={() => setOpen(true)}
          >
            Leave a review
          </button>
        }
      />

      <LeaveReviewDialog
        open={open}
        vendorId={vendorId}
        businessName={businessName}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
