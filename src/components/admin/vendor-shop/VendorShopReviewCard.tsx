/**
 * One customer review in the shop reviews list.
 */
import { StarRating } from "@/components/ui/StarRating";
import type { VendorShopReview } from "@/types/vendor-shop";
import { formatDisplayDate } from "@/utils/format";
import { ratingFlagPublicTag } from "@/utils/rating-flag-label";

export function VendorShopReviewCard({ review }: { review: VendorShopReview }) {
  return (
    <article className="rounded-2xl bg-[#faf8f2]/80 p-4 ring-1 ring-border/70 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold text-foreground">{review.reviewerName}</p>
          {review.status === "FLAGGED" ? (
            <span className="inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-900">
              {ratingFlagPublicTag(review.flagReason)}
            </span>
          ) : null}
        </div>
        <StarRating value={review.score} size="sm" />
      </div>
      {review.comment ? (
        <p className="mt-2 text-sm leading-relaxed text-foreground/80">{review.comment}</p>
      ) : (
        <p className="mt-2 text-sm italic text-muted">No written comment.</p>
      )}
      <p className="mt-3 text-xs text-muted">{formatDisplayDate(review.createdAt)}</p>
    </article>
  );
}
