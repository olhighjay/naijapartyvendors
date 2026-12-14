"use client";

import { useActionState, useEffect } from "react";
import { resendVerification, type ResendVerifyData } from "@/app/actions/verify";
import type { ActionResult } from "@/utils/action-result";
import { FieldError } from "@/components/ui/FieldError";
import { useToastStore } from "@/stores/toast-store";
import { resendSuccessMessage } from "@/utils/verification";

export function VerifyResendForm({
  token,
  channelLabelText,
}: {
  token: string;
  channelLabelText: string;
}) {
  const showToast = useToastStore((state) => state.showToast);
  const [state, action, pending] = useActionState<
    ActionResult<ResendVerifyData> | null,
    FormData
  >(resendVerification, null);

  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      if (state.data?.alreadyVerified) {
        showToast(
          state.data.bothVerified
            ? `Your ${channelLabelText} is already verified. Your business listing is now under review.`
            : `Your ${channelLabelText} is already verified.`,
          "info",
        );
        return;
      }
      showToast(resendSuccessMessage(state.data?.channel ?? "EMAIL"), "success");
      return;
    }
    if (state.error) showToast(state.error, "error");
  }, [state, channelLabelText, showToast]);

  if (state?.ok) {
    if (state.data?.alreadyVerified) {
      return (
        <p className="mt-4 text-sm text-foreground">
          Your {channelLabelText} is already verified
          {state.data.bothVerified
            ? ". Your business listing is now under review."
            : "."}
        </p>
      );
    }
    return (
      <p className="mt-4 text-sm text-primary">
        {resendSuccessMessage(state.data?.channel ?? "EMAIL")}
      </p>
    );
  }

  return (
    <form action={action} className="mt-6 space-y-3">
      <input type="hidden" name="token" value={token} />
      <p className="text-sm text-muted">
        This link has expired. Request a new {channelLabelText} verification
        link (valid for 24 hours).
      </p>
      {state?.error ? <FieldError message={state.error} /> : null}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
      >
        {pending ? "Sending…" : `Send new ${channelLabelText} link`}
      </button>
    </form>
  );
}
