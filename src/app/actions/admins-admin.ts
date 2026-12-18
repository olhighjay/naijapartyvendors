"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, requirePermissionAction } from "@/lib/auth";
import { adminAuditActor, logAudit } from "@/services/audit";
import {
  failure,
  success,
  toFailure,
  toRawObject,
  validationFailure,
  type ActionResult,
} from "@/utils/action-result";
import { AuditActions } from "@/utils/audit-actions";
import {
  changeOwnPasswordSchema,
  forgotPasswordSchema,
  inviteAdminSchema,
  setPasswordFromTokenSchema,
  updateOwnProfileSchema,
} from "@/utils/validation";
import {
  activateAdminWithInvite,
  cancelPasswordChange,
  changeOwnPassword,
  deleteAdmin,
  disableAdmin,
  enableAdmin,
  getAdminById,
  inviteAdmin,
  requestAdminPasswordReset,
  resendAdminInvite,
  resetAdminPasswordWithToken,
  revokeAdminInvite,
  setAdminAvatarPath,
  updateAdmin,
  type SafeAdmin,
} from "@/services/admins";
import {
  deleteAdminUploads,
  deleteStoredFile,
  filesFromFormData,
  prepareImages,
  saveAdminAvatar,
} from "@/services/uploads";

type Input = FormData | Record<string, unknown>;

function refreshInternalUsers() {
  revalidatePath("/admin/internal-users");
  revalidatePath("/admin/profile");
  revalidatePath("/admin");
}

function refreshProfile() {
  revalidatePath("/admin/profile");
  revalidatePath("/admin");
}

export async function inviteAdminAction(
  input: Input,
): Promise<ActionResult<{ id: string; emailSent: boolean }>> {
  const me = await requirePermissionAction("internal_users.manage");
  try {
    const parsed = inviteAdminSchema.safeParse(toRawObject(input));
    if (!parsed.success) return validationFailure(parsed.error);
    const result = await inviteAdmin({
      name: parsed.data.name,
      email: parsed.data.email,
      role: parsed.data.role,
      note: parsed.data.note,
    });
    refreshInternalUsers();
    await logAudit({
      action: AuditActions.ADMIN_INVITE,
      ...adminAuditActor(me),
      entityType: "AdminUser",
      entityId: result.admin.id,
      whatChanged: `Invited ${parsed.data.name} <${parsed.data.email}> as ${parsed.data.role}`,
      metadata: { role: parsed.data.role, emailSent: result.emailSent },
    });
    return success({ id: result.admin.id, emailSent: result.emailSent });
  } catch (err) {
    return toFailure(err);
  }
}

export async function resendAdminInviteAction(id: string): Promise<ActionResult> {
  const me = await requirePermissionAction("internal_users.manage");
  try {
    await resendAdminInvite(id);
    refreshInternalUsers();
    await logAudit({
      action: AuditActions.ADMIN_INVITE_RESEND,
      ...adminAuditActor(me),
      entityType: "AdminUser",
      entityId: id,
      whatChanged: "Resent admin invite",
    });
    return success();
  } catch (err) {
    return toFailure(err);
  }
}

export async function revokeAdminInviteAction(id: string): Promise<ActionResult> {
  const me = await requirePermissionAction("internal_users.manage");
  try {
    const removed = await revokeAdminInvite(id);
    await deleteAdminUploads(removed.id);
    refreshInternalUsers();
    await logAudit({
      action: AuditActions.ADMIN_INVITE_REVOKE,
      ...adminAuditActor(me),
      entityType: "AdminUser",
      entityId: removed.id,
      whatChanged: "Revoked admin invite",
    });
    return success();
  } catch (err) {
    return toFailure(err);
  }
}

export async function disableAdminAction(id: string): Promise<ActionResult<SafeAdmin>> {
  const me = await requirePermissionAction("internal_users.manage");
  if (me.id === id) return failure("You cannot suspend your own account.");
  try {
    const admin = await disableAdmin(id);
    refreshInternalUsers();
    await logAudit({
      action: AuditActions.ADMIN_DISABLE,
      ...adminAuditActor(me),
      entityType: "AdminUser",
      entityId: admin.id,
      whatChanged: "Admin status",
      from: "ACTIVE",
      to: "DISABLED",
      metadata: { name: admin.name, email: admin.email },
    });
    return success(admin);
  } catch (err) {
    return toFailure(err);
  }
}

export async function enableAdminAction(id: string): Promise<ActionResult<SafeAdmin>> {
  const me = await requirePermissionAction("internal_users.manage");
  try {
    const admin = await enableAdmin(id);
    refreshInternalUsers();
    await logAudit({
      action: AuditActions.ADMIN_ENABLE,
      ...adminAuditActor(me),
      entityType: "AdminUser",
      entityId: admin.id,
      whatChanged: "Admin status",
      from: "DISABLED",
      to: "ACTIVE",
      metadata: { name: admin.name, email: admin.email },
    });
    return success(admin);
  } catch (err) {
    return toFailure(err);
  }
}

export async function deleteAdminAction(id: string): Promise<ActionResult> {
  const me = await requirePermissionAction("internal_users.manage");
  if (me.id === id) return failure("You cannot remove your own account.");
  try {
    const removed = await deleteAdmin(id);
    await deleteAdminUploads(removed.id);
    refreshInternalUsers();
    await logAudit({
      action: AuditActions.ADMIN_DELETE,
      ...adminAuditActor(me),
      entityType: "AdminUser",
      entityId: removed.id,
      whatChanged: "Deleted admin account",
    });
    return success();
  } catch (err) {
    return toFailure(err);
  }
}

export async function updateOwnProfileAction(
  input: Input,
): Promise<ActionResult<SafeAdmin>> {
  const me = await requireAdmin();
  if (me.role === "SUPER_ADMIN") {
    return failure("Super Admin name and email cannot be changed.");
  }
  try {
    const parsed = updateOwnProfileSchema.safeParse(toRawObject(input));
    if (!parsed.success) return validationFailure(parsed.error);
    // Email is immutable for all roles; only name can be updated here
    const admin = await updateAdmin(me.id, {
      name: parsed.data.name,
    });
    refreshProfile();
    await logAudit({
      action: AuditActions.ADMIN_PROFILE_UPDATE,
      ...adminAuditActor(me),
      entityType: "AdminUser",
      entityId: admin.id,
      whatChanged: "Admin name",
      from: me.name,
      to: parsed.data.name,
    });
    return success(admin);
  } catch (err) {
    return toFailure(err);
  }
}

export async function changeOwnPasswordAction(
  input: Input,
): Promise<ActionResult<{ emailSent: boolean }>> {
  const me = await requireAdmin();
  try {
    const parsed = changeOwnPasswordSchema.safeParse(toRawObject(input));
    if (!parsed.success) return validationFailure(parsed.error);
    const result = await changeOwnPassword({
      adminId: me.id,
      currentPassword: parsed.data.currentPassword,
      newPassword: parsed.data.newPassword,
    });
    refreshProfile();
    await logAudit({
      action: AuditActions.AUTH_PASSWORD_CHANGE,
      ...adminAuditActor(me),
      entityType: "AdminUser",
      entityId: me.id,
      whatChanged: "Requested password change confirmation",
      metadata: { emailSent: result.emailSent },
    });
    return success({ emailSent: result.emailSent });
  } catch (err) {
    return toFailure(err);
  }
}

export async function updateOwnAvatarAction(
  formData: FormData,
): Promise<ActionResult<{ avatarPath: string }>> {
  const me = await requireAdmin();
  try {
    const files = filesFromFormData(formData, "avatar").slice(0, 1);
    if (files.length === 0) return failure("Choose a profile picture to upload.");

    const prepared = await prepareImages(files, 0);
    if (prepared.errors.length > 0 || prepared.images.length === 0) {
      return failure(prepared.errors[0] ?? "Could not read that image.");
    }

    const saved = await saveAdminAvatar(me.id, prepared.images[0]);
    if ("error" in saved) return failure(saved.error);

    const existing = await getAdminById(me.id);
    if (existing?.avatarPath) await deleteStoredFile(existing.avatarPath);

    await setAdminAvatarPath(me.id, saved.path);
    refreshProfile();
    await logAudit({
      action: AuditActions.ADMIN_AVATAR_UPDATE,
      ...adminAuditActor(me),
      entityType: "AdminUser",
      entityId: me.id,
      whatChanged: "Updated profile avatar",
    });
    return success({ avatarPath: saved.path });
  } catch (err) {
    return toFailure(err);
  }
}

export async function removeOwnAvatarAction(): Promise<ActionResult> {
  const me = await requireAdmin();
  try {
    const existing = await getAdminById(me.id);
    if (existing?.avatarPath) await deleteStoredFile(existing.avatarPath);
    await setAdminAvatarPath(me.id, null);
    refreshProfile();
    await logAudit({
      action: AuditActions.ADMIN_AVATAR_REMOVE,
      ...adminAuditActor(me),
      entityType: "AdminUser",
      entityId: me.id,
      whatChanged: "Removed profile avatar",
    });
    return success();
  } catch (err) {
    return toFailure(err);
  }
}

export async function activateAdminInviteAction(
  input: Input,
): Promise<ActionResult> {
  try {
    const parsed = setPasswordFromTokenSchema.safeParse(toRawObject(input));
    if (!parsed.success) return validationFailure(parsed.error);
    await activateAdminWithInvite({
      token: parsed.data.token,
      password: parsed.data.password,
    });
    await logAudit({
      action: AuditActions.AUTH_INVITE_ACTIVATE,
      actorType: "PUBLIC",
      whatChanged: "Activated admin invite and set password",
    });
    return success();
  } catch (err) {
    return toFailure(err);
  }
}

export async function requestPasswordResetAction(
  input: Input,
): Promise<ActionResult> {
  try {
    const parsed = forgotPasswordSchema.safeParse(toRawObject(input));
    if (!parsed.success) return validationFailure(parsed.error);
    await requestAdminPasswordReset(parsed.data.email);
    await logAudit({
      action: AuditActions.AUTH_PASSWORD_RESET_REQUEST,
      actorType: "PUBLIC",
      actorLabel: parsed.data.email,
      whatChanged: "Requested admin password reset",
    });
    // Always generic success so emails cannot be enumerated
    return success();
  } catch (err) {
    return toFailure(err);
  }
}

export async function resetPasswordWithTokenAction(
  input: Input,
): Promise<ActionResult> {
  try {
    const parsed = setPasswordFromTokenSchema.safeParse(toRawObject(input));
    if (!parsed.success) return validationFailure(parsed.error);
    await resetAdminPasswordWithToken({
      token: parsed.data.token,
      password: parsed.data.password,
    });
    await logAudit({
      action: AuditActions.AUTH_PASSWORD_RESET,
      actorType: "PUBLIC",
      whatChanged: "Reset admin password via token",
    });
    return success();
  } catch (err) {
    return toFailure(err);
  }
}

export async function cancelPasswordChangeAction(
  token: string,
): Promise<ActionResult> {
  try {
    await cancelPasswordChange(token);
    await logAudit({
      action: AuditActions.AUTH_PASSWORD_CHANGE_CANCEL,
      actorType: "PUBLIC",
      whatChanged: "Cancelled pending password change",
    });
    return success();
  } catch (err) {
    return toFailure(err);
  }
}
