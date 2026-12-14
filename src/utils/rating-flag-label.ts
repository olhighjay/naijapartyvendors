/**
 * Human labels for rating flag reasons (public badges + admin UI).
 */
import type { RatingFlagReason } from "@/generated/prisma/client";

export const RATING_FLAG_REASONS: {
  value: RatingFlagReason;
  label: string;
  publicTag: string;
}[] = [
  { value: "UNTRUE", label: "Untrue", publicTag: "Flagged as untrue" },
  { value: "MISLEADING", label: "Misleading", publicTag: "Flagged as misleading" },
  { value: "SPAM", label: "Spam", publicTag: "Flagged as spam" },
  { value: "OTHER", label: "Other", publicTag: "Flagged" },
];

export function ratingFlagPublicTag(
  reason: RatingFlagReason | null | undefined,
): string {
  if (!reason) return "Flagged";
  return (
    RATING_FLAG_REASONS.find((item) => item.value === reason)?.publicTag ??
    "Flagged"
  );
}
