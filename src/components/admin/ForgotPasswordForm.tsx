/**
 * Request a password-reset email from the login flow.
 */
"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { requestPasswordResetAction } from "@/app/actions/admins-admin";
import { Button } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/FieldError";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { useToastStore } from "@/stores/toast-store";

export function ForgotPasswordForm() {
  const showToast = useToastStore((state) => state.showToast);
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState(false);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      setError(undefined);
      const result = await requestPasswordResetAction(formData);
      if (!result.ok) {
        const message = result.error ?? "Could not send reset email.";
        setError(message);
        showToast(message, "error");
        return;
      }
      setSent(true);
      showToast(
        "If that email is registered, you’ll receive a reset link shortly.",
        "success",
      );
    });
  }

  if (sent) {
    return (
      <div className="mt-8 space-y-4">
        <p className="text-sm text-foreground/80">
          If an active account exists for that email, we sent a link to reset the
          password. Check your inbox (and spam folder).
        </p>
        <Link
          href="/admin/login"
          className="inline-flex text-sm font-semibold text-primary hover:underline"
        >
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="mt-2 text-sm text-muted">
        Enter your admin email and we’ll send a link to set a new password.
      </p>
      <form className="mt-8 space-y-4" onSubmit={onSubmit}>
        <div>
          <Label htmlFor="forgot-email">Email</Label>
          <Input
            id="forgot-email"
            name="email"
            type="email"
            required
            autoComplete="username"
            disabled={pending}
          />
        </div>
        {error ? <FieldError message={error} /> : null}
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "Sending…" : "Send reset link"}
        </Button>
        <p className="text-center text-sm text-muted">
          <Link href="/admin/login" className="font-semibold text-primary hover:underline">
            Back to sign in
          </Link>
        </p>
      </form>
    </>
  );
}
