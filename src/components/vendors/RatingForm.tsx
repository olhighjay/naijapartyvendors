"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { submitRating } from "@/app/actions/ratings";
import { Button } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/FieldError";
import { Label } from "@/components/ui/Label";
import { StarRating } from "@/components/ui/StarRating";
import { Textarea } from "@/components/ui/Textarea";
import { requestGoogleIdToken } from "@/lib/google-gis";

const googleClientId =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || "";

export function RatingForm({
  vendorId,
  embedded = false,
  onSubmitted,
}: {
  vendorId: string;
  /** When true, skip the outer card chrome (e.g. inside a modal). */
  embedded?: boolean;
  onSubmitted?: () => void;
}) {
  const router = useRouter();
  const [score, setScore] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>();
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  if (done) {
    return (
      <p className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">
        Thanks — your review is now on this vendor’s profile.
      </p>
    );
  }

  if (!googleClientId) {
    return (
      <p className="rounded-xl bg-surface p-4 text-sm text-muted ring-1 ring-border">
        Reviews aren’t available right now. Please try again later.
      </p>
    );
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);
    setFieldErrors(undefined);

    if (score < 1) {
      setFieldErrors({ score: "Select a rating first." });
      return;
    }

    startTransition(async () => {
      let idToken: string;
      try {
        idToken = await requestGoogleIdToken(googleClientId);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Sign in with Google to submit your review.",
        );
        return;
      }

      const formData = new FormData();
      formData.set("vendorId", vendorId);
      formData.set("score", String(score));
      formData.set("comment", comment);
      formData.set("idToken", idToken);

      const result = await submitRating(null, formData);
      if (!result.ok) {
        setError(result.error ?? "Could not submit your review.");
        setFieldErrors(result.fieldErrors);
        return;
      }
      setDone(true);
      router.refresh();
      onSubmitted?.();
    });
  }

  return (
    <form
      onSubmit={onSubmit}
      className={
        embedded
          ? "space-y-4"
          : "space-y-4 rounded-2xl bg-surface p-5 ring-1 ring-border"
      }
    >
      <div>
        <Label>Your rating</Label>
        <StarRating
          value={score}
          onChange={(next) => {
            setScore(next);
            setFieldErrors((current) =>
              current?.score ? { ...current, score: "" } : current,
            );
          }}
        />
        <FieldError message={fieldErrors?.score} />
      </div>
      <div>
        <Label htmlFor="comment">Comment (optional)</Label>
        <Textarea
          id="comment"
          name="comment"
          maxLength={600}
          rows={4}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          disabled={pending}
        />
        <FieldError message={fieldErrors?.comment} />
      </div>
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
      <Button type="submit" disabled={pending} className="w-full sm:w-auto">
        {pending ? "Signing in / submitting…" : "Submit review with Google"}
      </Button>
    </form>
  );
}
