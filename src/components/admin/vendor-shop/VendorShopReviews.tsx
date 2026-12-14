/**
 * Reviews section with client-side “Load more” pagination.
 * Initial batch size is small so the page stays calm; more rows append on click.
 */
"use client";

import { useMemo, useState, type ReactNode } from "react";
import { VendorShopReviewCard } from "@/components/admin/vendor-shop/VendorShopReviewCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { StarRating } from "@/components/ui/StarRating";
import type { VendorShopReview } from "@/types/vendor-shop";
import { formatRating } from "@/utils/format";

const INITIAL_VISIBLE = 3;
const LOAD_MORE_STEP = 3;

export function VendorShopReviews({
  reviews,
  ratingAverage,
  ratingCount,
  headerAction,
}: {
  reviews: VendorShopReview[];
  ratingAverage: number;
  ratingCount: number;
  /** Optional control beside the average (e.g. Leave a review). */
  headerAction?: ReactNode;
}) {
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);

  const visibleReviews = useMemo(
    () => reviews.slice(0, visibleCount),
    [reviews, visibleCount],
  );
  const hasMore = visibleCount < reviews.length;

  return (
    <section aria-labelledby="vendor-shop-reviews-heading" className="mt-12 border-t border-border/70 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2
            id="vendor-shop-reviews-heading"
            className="font-display text-2xl font-semibold text-foreground"
          >
            Reviews
          </h2>
          <p className="mt-1 text-sm text-muted">
            What customers have shared about this listing.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-full bg-[#faf8f2] px-3 py-1.5 ring-1 ring-border/60">
            <StarRating value={ratingAverage} size="sm" />
            <span className="text-sm font-medium text-foreground">
              {formatRating(ratingAverage)}
            </span>
            <span className="text-sm text-muted">({ratingCount})</span>
          </div>
          {headerAction}
        </div>
      </div>

      {reviews.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            variant="ratings"
            title="No reviews yet"
            description="Customer reviews for this vendor will appear here once they’re submitted."
            className="bg-[#faf8f2]/70 py-8"
          />
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {visibleReviews.map((review) => (
              <VendorShopReviewCard key={review.id} review={review} />
            ))}
          </div>
          {hasMore ? (
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                className="inline-flex h-11 items-center justify-center rounded-full border border-border bg-white px-6 text-sm font-semibold text-foreground transition hover:bg-[#faf8f2]"
                onClick={() => setVisibleCount((count) => count + LOAD_MORE_STEP)}
              >
                Load more reviews
              </button>
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}
