/**
 * Which moderation controls are available for a vendor in the current state.
 * Shared by the shop view buttons and the vendors table row / bulk menus.
 */
export type VendorModerationCapabilities = {
  /** APPROVED listings only */
  canEdit: boolean;
  /** Email verified + PENDING or REJECTED */
  canApprove: boolean;
  /** Email verified + PENDING */
  canReject: boolean;
  /** APPROVED → hide from public directory */
  canSuspend: boolean;
  /** SUSPENDED → put back live */
  canRestore: boolean;
  /** REJECTED → PENDING for another look */
  canReopen: boolean;
  /** Outstanding email verification step */
  canResendEmail: boolean;
};
