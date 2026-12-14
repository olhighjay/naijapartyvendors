/**
 * Logged-in admin: edit name (non–Super Admin) and upload a profile picture.
 * Email is never editable. Super Admin name/email are read-only (seeded).
 * Password changes live in AdminChangePasswordForm.
 */
"use client";

import { useRef, useState, useTransition, type FormEvent, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import {
  removeOwnAvatarAction,
  updateOwnAvatarAction,
  updateOwnProfileAction,
} from "@/app/actions/admins-admin";
import { AdminAvatar } from "@/components/admin/AdminAvatar";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { useConfirmDialogStore } from "@/stores/confirm-dialog-store";
import { useToastStore } from "@/stores/toast-store";
import type { AuthAdmin } from "@/types/auth";

export function AdminProfileForm({ admin }: { admin: AuthAdmin }) {
  const router = useRouter();
  const showToast = useToastStore((state) => state.showToast);
  const askConfirmation = useConfirmDialogStore((state) => state.askConfirmation);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pending, startTransition] = useTransition();
  const [avatarPending, setAvatarPending] = useState(false);
  const isSuperAdmin = admin.role === "SUPER_ADMIN";

  function onSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSuperAdmin) return;
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await updateOwnProfileAction(formData);
      if (!result.ok) {
        showToast(result.error ?? "Could not save profile.", "error");
        return;
      }
      showToast("Profile updated.", "success");
      router.refresh();
    });
  }

  async function onAvatarSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const formData = new FormData();
    formData.set("avatar", file);
    setAvatarPending(true);
    try {
      const result = await updateOwnAvatarAction(formData);
      if (!result.ok) {
        showToast(result.error ?? "Could not upload photo.", "error");
        return;
      }
      showToast("Profile picture updated.", "success");
      router.refresh();
    } finally {
      setAvatarPending(false);
    }
  }

  async function onRemoveAvatar() {
    const confirmed = await askConfirmation({
      title: "Remove photo",
      message: "Remove your profile picture?",
      confirmLabel: "Remove",
      cancelLabel: "Cancel",
      tone: "danger",
    });
    if (!confirmed) return;

    setAvatarPending(true);
    try {
      const result = await removeOwnAvatarAction();
      if (!result.ok) {
        showToast(result.error ?? "Could not remove photo.", "error");
        return;
      }
      showToast("Profile picture removed.", "success");
      router.refresh();
    } finally {
      setAvatarPending(false);
    }
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-white p-5 ring-1 ring-border">
        <h2 className="text-base font-semibold text-foreground">Profile picture</h2>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <AdminAvatar name={admin.name} avatarPath={admin.avatarPath} size="xl" />
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(event) => void onAvatarSelected(event)}
            />
            <Button
              type="button"
              size="sm"
              disabled={avatarPending}
              onClick={() => fileInputRef.current?.click()}
            >
              {avatarPending ? "Uploading…" : admin.avatarPath ? "Change photo" : "Upload photo"}
            </Button>
            {admin.avatarPath ? (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={avatarPending}
                onClick={() => void onRemoveAvatar()}
              >
                Remove
              </Button>
            ) : null}
          </div>
        </div>
      </section>

      <form
        onSubmit={onSaveProfile}
        className="space-y-4 rounded-2xl bg-white p-5 ring-1 ring-border"
      >
        <h2 className="text-base font-semibold text-foreground">Account details</h2>
        {isSuperAdmin ? (
          <p className="text-sm text-muted">
            Super Admin name and email cannot be changed.
          </p>
        ) : (
          <p className="text-sm text-muted">
            You can update your display name. Email cannot be changed.
          </p>
        )}
        <div>
          <Label htmlFor="profile-name">Name</Label>
          <Input
            id="profile-name"
            name="name"
            required
            defaultValue={admin.name}
            disabled={pending || isSuperAdmin}
            readOnly={isSuperAdmin}
          />
        </div>
        <div>
          <Label htmlFor="profile-email">Email</Label>
          <Input
            id="profile-email"
            type="email"
            defaultValue={admin.email}
            disabled
            readOnly
          />
        </div>
        {!isSuperAdmin ? (
          <div className="pt-1">
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save changes"}
            </Button>
          </div>
        ) : null}
      </form>
    </div>
  );
}
