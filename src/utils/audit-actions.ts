/** Canonical audit action names (dot-namespaced). */
export const AuditActions = {
  AUTH_LOGIN: "auth.login",
  AUTH_LOGIN_FAILED: "auth.login_failed",
  AUTH_LOGOUT: "auth.logout",
  AUTH_PASSWORD_RESET_REQUEST: "auth.password_reset_request",
  AUTH_PASSWORD_RESET: "auth.password_reset",
  AUTH_PASSWORD_CHANGE: "auth.password_change",
  AUTH_PASSWORD_CHANGE_CANCEL: "auth.password_change_cancel",
  AUTH_INVITE_ACTIVATE: "auth.invite_activate",

  VENDOR_REGISTER: "vendor.register",
  VENDOR_CREATE: "vendor.create",
  VENDOR_UPDATE: "vendor.update",
  VENDOR_APPROVE: "vendor.approve",
  VENDOR_REJECT: "vendor.reject",
  VENDOR_REOPEN: "vendor.reopen",
  VENDOR_SUSPEND: "vendor.suspend",
  VENDOR_RESTORE: "vendor.restore",
  VENDOR_DELETE: "vendor.delete",
  VENDOR_BULK: "vendor.bulk_moderation",
  VENDOR_RESEND_VERIFICATION: "vendor.resend_verification",
  VENDOR_VERIFY: "vendor.verify",
  VENDOR_PHOTOS_ADD: "vendor.photos_add",
  VENDOR_PHOTO_REMOVE: "vendor.photo_remove",
  VENDOR_PHOTOS_REORDER: "vendor.photos_reorder",
  VENDOR_VIDEOS_ADD: "vendor.videos_add",
  VENDOR_VIDEO_REMOVE: "vendor.video_remove",
  VENDOR_WHATSAPP_CLICK: "vendor.whatsapp_click",
  VENDOR_PROFILE_VIEW: "vendor.profile_view",

  CATEGORY_CREATE: "category.create",
  CATEGORY_UPDATE: "category.update",
  CATEGORY_REORDER: "category.reorder",
  CATEGORY_RETIRE: "category.retire",
  CATEGORY_REACTIVATE: "category.reactivate",

  RATING_SUBMIT: "rating.submit",
  RATING_FLAG: "rating.flag",
  RATING_UNFLAG: "rating.unflag",
  RATING_SOFT_DELETE: "rating.soft_delete",
  RATING_RESTORE: "rating.restore",
  RATING_HIDE: "rating.hide",
  RATING_PUBLISH: "rating.publish",
  REVIEWER_BAN: "reviewer.ban",
  REVIEWER_UNBAN: "reviewer.unban",

  ADMIN_INVITE: "admin.invite",
  ADMIN_INVITE_RESEND: "admin.invite_resend",
  ADMIN_INVITE_REVOKE: "admin.invite_revoke",
  ADMIN_DISABLE: "admin.disable",
  ADMIN_ENABLE: "admin.enable",
  ADMIN_DELETE: "admin.delete",
  ADMIN_PROFILE_UPDATE: "admin.profile_update",
  ADMIN_AVATAR_UPDATE: "admin.avatar_update",
  ADMIN_AVATAR_REMOVE: "admin.avatar_remove",

  SETTINGS_UPDATE: "settings.update",

  SUPPORT_TICKET_CREATE: "support.ticket_create",
  SUPPORT_TICKET_REPLY_CUSTOMER: "support.reply_customer",
  SUPPORT_TICKET_REPLY_ADMIN: "support.reply_admin",
  SUPPORT_TICKET_CLOSE: "support.ticket_close",
  SUPPORT_TICKET_REOPEN: "support.ticket_reopen",
} as const;

export type AuditAction = (typeof AuditActions)[keyof typeof AuditActions];

/** Default “what changed” labels for each action key. */
export const AuditChangeLabels: Record<AuditAction, string> = {
  [AuditActions.AUTH_LOGIN]: "Admin signed in",
  [AuditActions.AUTH_LOGIN_FAILED]: "Failed admin sign-in",
  [AuditActions.AUTH_LOGOUT]: "Admin signed out",
  [AuditActions.AUTH_PASSWORD_RESET_REQUEST]: "Password reset requested",
  [AuditActions.AUTH_PASSWORD_RESET]: "Password reset",
  [AuditActions.AUTH_PASSWORD_CHANGE]: "Password change requested",
  [AuditActions.AUTH_PASSWORD_CHANGE_CANCEL]: "Password change cancelled",
  [AuditActions.AUTH_INVITE_ACTIVATE]: "Admin invite activated",

  [AuditActions.VENDOR_REGISTER]: "Vendor registered",
  [AuditActions.VENDOR_CREATE]: "Vendor created",
  [AuditActions.VENDOR_UPDATE]: "Vendor updated",
  [AuditActions.VENDOR_APPROVE]: "Vendor status",
  [AuditActions.VENDOR_REJECT]: "Vendor status",
  [AuditActions.VENDOR_REOPEN]: "Vendor status",
  [AuditActions.VENDOR_SUSPEND]: "Vendor status",
  [AuditActions.VENDOR_RESTORE]: "Vendor status",
  [AuditActions.VENDOR_DELETE]: "Vendor deleted",
  [AuditActions.VENDOR_BULK]: "Bulk vendor moderation",
  [AuditActions.VENDOR_RESEND_VERIFICATION]: "Verification resent",
  [AuditActions.VENDOR_VERIFY]: "Vendor contact verified",
  [AuditActions.VENDOR_PHOTOS_ADD]: "Vendor photos added",
  [AuditActions.VENDOR_PHOTO_REMOVE]: "Vendor photo removed",
  [AuditActions.VENDOR_PHOTOS_REORDER]: "Vendor photos reordered",
  [AuditActions.VENDOR_VIDEOS_ADD]: "Vendor videos added",
  [AuditActions.VENDOR_VIDEO_REMOVE]: "Vendor video removed",
  [AuditActions.VENDOR_WHATSAPP_CLICK]: "WhatsApp click",
  [AuditActions.VENDOR_PROFILE_VIEW]: "Vendor profile view",

  [AuditActions.CATEGORY_CREATE]: "Category created",
  [AuditActions.CATEGORY_UPDATE]: "Category updated",
  [AuditActions.CATEGORY_REORDER]: "Categories reordered",
  [AuditActions.CATEGORY_RETIRE]: "Category status",
  [AuditActions.CATEGORY_REACTIVATE]: "Category status",

  [AuditActions.RATING_SUBMIT]: "Rating submitted",
  [AuditActions.RATING_FLAG]: "Rating flagged",
  [AuditActions.RATING_UNFLAG]: "Rating unflagged",
  [AuditActions.RATING_SOFT_DELETE]: "Rating soft-deleted",
  [AuditActions.RATING_RESTORE]: "Rating restored",
  [AuditActions.RATING_HIDE]: "Rating hidden",
  [AuditActions.RATING_PUBLISH]: "Rating published",
  [AuditActions.REVIEWER_BAN]: "Reviewer status",
  [AuditActions.REVIEWER_UNBAN]: "Reviewer status",

  [AuditActions.ADMIN_INVITE]: "Admin invited",
  [AuditActions.ADMIN_INVITE_RESEND]: "Admin invite resent",
  [AuditActions.ADMIN_INVITE_REVOKE]: "Admin invite revoked",
  [AuditActions.ADMIN_DISABLE]: "Admin status",
  [AuditActions.ADMIN_ENABLE]: "Admin status",
  [AuditActions.ADMIN_DELETE]: "Admin deleted",
  [AuditActions.ADMIN_PROFILE_UPDATE]: "Admin profile updated",
  [AuditActions.ADMIN_AVATAR_UPDATE]: "Admin avatar updated",
  [AuditActions.ADMIN_AVATAR_REMOVE]: "Admin avatar removed",

  [AuditActions.SETTINGS_UPDATE]: "Settings updated",

  [AuditActions.SUPPORT_TICKET_CREATE]: "Support ticket created",
  [AuditActions.SUPPORT_TICKET_REPLY_CUSTOMER]: "Support customer reply",
  [AuditActions.SUPPORT_TICKET_REPLY_ADMIN]: "Support admin reply",
  [AuditActions.SUPPORT_TICKET_CLOSE]: "Support ticket status",
  [AuditActions.SUPPORT_TICKET_REOPEN]: "Support ticket status",
};

export function auditChangeLabel(action: string): string {
  return (
    AuditChangeLabels[action as AuditAction] ??
    action.replaceAll(".", " ").replaceAll("_", " ")
  );
}
