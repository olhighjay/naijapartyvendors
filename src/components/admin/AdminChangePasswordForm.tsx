/**
 * Change password on the profile page: current + new + confirm.
 * On success, an email is sent with a link to undo the change.
 */
"use client";

import { useTransition, type FormEvent } from "react";
import { changeOwnPasswordAction } from "@/app/actions/admins-admin";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { useToastStore } from "@/stores/toast-store";
import { MIN_PASSWORD_LENGTH } from "@/utils/constants";

export function AdminChangePasswordForm() {
  const showToast = useToastStore((state) => state.showToast);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const result = await changeOwnPasswordAction(formData);
      if (!result.ok) {
        showToast(result.error ?? "Could not change password.", "error");
        return;
      }

      if (result.data?.emailSent) {
        showToast(
          "Password updated. Check your email for a link to undo this change if it wasn’t you.",
          "success",
        );
      } else {
        showToast(
          "Password updated, but the confirmation email could not be sent.",
          "success",
        );
      }
      form.reset();
    });
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-2xl bg-white p-5 ring-1 ring-border"
    >
      <h2 className="text-base font-semibold text-foreground">Change password</h2>
      <p className="text-sm text-muted">
        After you change it, we’ll email you a link to restore the previous password
        if this wasn’t you.
      </p>
      <div>
        <Label htmlFor="current-password">Current password</Label>
        <Input
          id="current-password"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
          disabled={pending}
        />
      </div>
      <div>
        <Label htmlFor="new-password">New password</Label>
        <Input
          id="new-password"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          required
          disabled={pending}
        />
      </div>
      <div>
        <Label htmlFor="confirm-password">Confirm new password</Label>
        <Input
          id="confirm-password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          required
          disabled={pending}
        />
      </div>
      <div className="pt-1">
        <Button type="submit" disabled={pending}>
          {pending ? "Updating…" : "Update password"}
        </Button>
      </div>
    </form>
  );
}
