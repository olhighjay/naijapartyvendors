/**
 * Thin Server Actions meant to be used as HTML `action={...}` on `<form>`.
 *
 * Pattern:
 * 1. Read fields from FormData
 * 2. Call the real business action (vendors-admin, categories-admin, …)
 * 3. On failure → throw (shows as an error in the UI / Next error overlay)
 * 4. On success → `redirect(...)` to the right admin page
 *
 * Why separate from vendors-admin.ts?
 * Those actions return ActionResult for programmatic/client use;
 * these wrappers are for classic form posts that always navigate afterward.
 */
"use server";

import { redirect } from "next/navigation";
import {
  adminResendVerificationAction,
  approveVendorAction,
  createVendorAction,
  deleteVendorAction,
  rejectVendorAction,
  reopenVendorAction,
  restoreVendorAction,
  suspendVendorAction,
  updateVendorAction,
} from "@/app/actions/vendors-admin";
import {
  createCategoryAction,
  updateCategoryAction,
} from "@/app/actions/categories-admin";
import { updateSettingsAction } from "@/app/actions/settings-admin";
import {
  disableAdminAction,
  enableAdminAction,
  inviteAdminAction,
} from "@/app/actions/admins-admin";
import { logout } from "@/app/actions/auth";

/**
 * Turn a failed ActionResult into a thrown Error (stops the form action).
 * `never` return type tells TypeScript execution does not continue after this.
 */
function fail(result: { ok: boolean; error?: string }, fallback: string): never {
  throw new Error(result.error ?? fallback);
}

/** Approve a PENDING/REJECTED vendor → stay on their edit page */
export async function adminApproveFormAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const result = await approveVendorAction(id);
  if (!result.ok) fail(result, "Approve failed");
  redirect(`/admin/vendors/${id}`);
}

/** Reject a PENDING vendor (rejectionReason is optional) */
export async function adminRejectFormAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const reason = String(formData.get("rejectionReason") ?? "");
  const result = await rejectVendorAction(id, reason);
  if (!result.ok) fail(result, "Reject failed");
  redirect(`/admin/vendors/${id}`);
}

/** Suspend an APPROVED vendor (hides from public directory) */
export async function adminSuspendFormAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const result = await suspendVendorAction(id);
  if (!result.ok) fail(result, "Suspend failed");
  redirect(`/admin/vendors/${id}`);
}

/** Restore a SUSPENDED vendor back to APPROVED */
export async function adminRestoreFormAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const result = await restoreVendorAction(id);
  if (!result.ok) fail(result, "Restore failed");
  redirect(`/admin/vendors/${id}`);
}

/** Move a REJECTED vendor back to PENDING for another look */
export async function adminReopenFormAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const result = await reopenVendorAction(id);
  if (!result.ok) fail(result, "Reopen failed");
  redirect(`/admin/vendors/${id}`);
}

/**
 * Permanently delete a vendor.
 * Requires confirmName to match the business name exactly (typed confirmation).
 */
export async function adminDeleteFormAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const confirmName = String(formData.get("confirmName") ?? "");
  const result = await deleteVendorAction(id, confirmName);
  if (!result.ok) fail(result, "Delete failed");
  redirect("/admin/vendors");
}

/**
 * Resend outstanding email verification from the vendor detail page.
 * Redirect includes ?verificationResent=email for a success banner.
 */
export async function adminResendVerificationFormAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const result = await adminResendVerificationAction(id);
  if (!result.ok || !result.data) fail(result, "Could not resend verification link");
  redirect(`/admin/vendors/${id}?verificationResent=email`);
}

/** Create vendor from admin “Add New” form → open the new record */
export async function adminCreateVendorFormAction(formData: FormData) {
  const result = await createVendorAction(formData);
  if (!result.ok || !result.data) fail(result, "Create failed");
  redirect(`/admin/vendors/${result.data.id}`);
}

/** Save edits on the vendor detail form */
export async function adminUpdateVendorFormAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const result = await updateVendorAction(id, formData);
  if (!result.ok) fail(result, "Update failed");
  redirect(`/admin/vendors/${id}`);
}

export async function adminCreateCategoryFormAction(formData: FormData) {
  const result = await createCategoryAction(formData);
  if (!result.ok) fail(result, "Create failed");
  redirect("/admin/categories");
}

export async function adminUpdateCategoryFormAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const result = await updateCategoryAction(id, formData);
  if (!result.ok) fail(result, "Update failed");
  redirect("/admin/categories");
}

export async function adminUpdateSettingsFormAction(formData: FormData) {
  const result = await updateSettingsAction(formData);
  if (!result.ok) fail(result, "Save failed");
  redirect("/admin/settings");
}

export async function adminCreateUserFormAction(formData: FormData) {
  const result = await inviteAdminAction(formData);
  if (!result.ok) fail(result, "Invite failed");
  redirect("/admin/internal-users");
}

/** Enable or disable an admin account based on the posted `status` field */
export async function adminToggleUserFormAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  const result =
    status === "DISABLED" ? await disableAdminAction(id) : await enableAdminAction(id);
  if (!result.ok) fail(result, "Update failed");
  redirect("/admin/internal-users");
}

/** Sidebar / header logout button */
export async function logoutFormAction() {
  await logout();
}

/** Auto sign-out after inactivity (AdminIdleLogout). */
export async function logoutDueToIdleFormAction() {
  await logout({ reason: "idle" });
}
