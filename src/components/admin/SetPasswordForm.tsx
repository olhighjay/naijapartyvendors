/**
 * Shared form for invite activation and forgot-password reset (token + new password).
 */
"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/FieldError";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { useToastStore } from "@/stores/toast-store";
import { MIN_PASSWORD_LENGTH } from "@/utils/constants";
import type { ActionResult } from "@/utils/action-result";

type SetPasswordFormProps = {
  token: string;
  title: string;
  description: string;
  submitLabel: string;
  pendingLabel: string;
  successMessage: string;
  onSubmit: (input: {
    token: string;
    password: string;
    confirmPassword: string;
  }) => Promise<ActionResult>;
};

export function SetPasswordForm({
  token,
  title,
  description,
  submitLabel,
  pendingLabel,
  successMessage,
  onSubmit,
}: SetPasswordFormProps) {
  const router = useRouter();
  const showToast = useToastStore((state) => state.showToast);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirmPassword = String(form.get("confirmPassword") ?? "");

    startTransition(async () => {
      setError(undefined);
      const result = await onSubmit({ token, password, confirmPassword });
      if (!result.ok) {
        const message = result.error ?? "Something went wrong.";
        setError(message);
        showToast(message, "error");
        return;
      }
      showToast(successMessage, "success");
      router.push("/admin/login");
      router.refresh();
    });
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 shadow-sm">
      <h1 className="font-display text-3xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-muted">{description}</p>
      <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
        <input type="hidden" name="token" value={token} />
        <div>
          <Label htmlFor="password">New password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={MIN_PASSWORD_LENGTH}
            required
            disabled={pending}
          />
        </div>
        <div>
          <Label htmlFor="confirmPassword">Confirm password</Label>
          <Input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            minLength={MIN_PASSWORD_LENGTH}
            required
            disabled={pending}
          />
        </div>
        {error ? <FieldError message={error} /> : null}
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? pendingLabel : submitLabel}
        </Button>
      </form>
    </div>
  );
}
