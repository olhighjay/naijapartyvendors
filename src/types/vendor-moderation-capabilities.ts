/**
 * Which moderation controls are available for a vendor in the current state.
 * Shared by the shop view buttons and the vendors table row / bulk menus.
 */
export type VendorModerationCapabilities = {
  /** APPROVED listings only */
  canEdit: boolean;
  /** Both channels verified + PENDING or REJECTED */
  canApprove: boolean;
  /** Both channels verified + PENDING */
  canReject: boolean;
  /** APPROVED → hide from public directory */
  canSuspend: boolean;
  /** SUSPENDED → put back live */
  canRestore: boolean;
  /** REJECTED → PENDING for another look */
  canReopen: boolean;
  /** Outstanding email verification step */
  canResendEmail: boolean;
  /** Outstanding WhatsApp verification step */
  canResendWhatsapp: boolean;
};
