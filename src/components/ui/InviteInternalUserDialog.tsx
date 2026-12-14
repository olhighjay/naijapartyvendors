/**
 * Modal form to invite an internal user (Admin or Support).
 * Sends an activation email; Super Admin cannot be invited here.
 */
"use client";

import { useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { inviteAdminAction } from "@/app/actions/admins-admin";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { useInviteInternalUserDialogStore } from "@/stores/invite-internal-user-dialog-store";
import { useToastStore } from "@/stores/toast-store";
import { ADMIN_INVITE_NOTE_MAX_LENGTH } from "@/utils/constants";

export function InviteInternalUserDialog() {
  const router = useRouter();
  const showToast = useToastStore((state) => state.showToast);
  const open = useInviteInternalUserDialogStore((state) => state.open);
  const closeInviteInternalUser = useInviteInternalUserDialogStore(
    (state) => state.closeInviteInternalUser,
  );
  const [pending, startTransition] = useTransition();

  if (!open) return null;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const result = await inviteAdminAction(formData);
      if (!result.ok) {
        showToast(result.error ?? "Could not send invitation.", "error");
        return;
      }

      if (result.data?.emailSent) {
        showToast("Invitation sent. They’ll get an email to activate.", "success");
      } else {
        showToast(
          "User was created, but the invitation email could not be sent. Try Resend invitation.",
          "error",
        );
      }

      form.reset();
      closeInviteInternalUser();
      router.refresh();
    });
  }

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label="Dismiss dialog"
        disabled={pending}
        onClick={() => closeInviteInternalUser()}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="invite-internal-user-title"
        className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-xl ring-1 ring-border"
      >
        <h2
          id="invite-internal-user-title"
          className="text-lg font-semibold text-foreground"
        >
          Add internal user
        </h2>
        <p className="mt-1 text-sm text-muted">
          They’ll receive an email to activate their account and set a password.
        </p>

        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          <div>
            <Label htmlFor="invite-name">Name</Label>
            <Input id="invite-name" name="name" required disabled={pending} />
          </div>
          <div>
            <Label htmlFor="invite-email">Email</Label>
            <Input
              id="invite-email"
              name="email"
              type="email"
              required
              disabled={pending}
            />
          </div>
          <div>
            <Label htmlFor="invite-role">Role</Label>
            <Select
              id="invite-role"
              name="role"
              defaultValue="ADMIN"
              disabled={pending}
            >
              <option value="ADMIN">Admin</option>
              <option value="SUPPORT">Support</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="invite-note">Note (optional)</Label>
            <Textarea
              id="invite-note"
              name="note"
              maxLength={ADMIN_INVITE_NOTE_MAX_LENGTH}
              disabled={pending}
              rows={3}
              placeholder="Internal note for your team"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={pending}
              onClick={() => closeInviteInternalUser()}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Sending…" : "Send invitation"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
