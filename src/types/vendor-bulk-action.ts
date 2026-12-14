/**
 * Supported mass moderation actions from the vendors table selection bar.
 */
export type VendorBulkActionKind =
  | "approve"
  | "reject"
  | "suspend"
  | "restore"
  | "reopen"
  | "resend_verification";

/**
 * Summary returned after a bulk moderation run.
 *
 * @property succeeded - Vendors that changed successfully
 * @property skipped   - Vendors skipped (wrong status / not eligible)
 * @property failed    - Vendors that threw an unexpected error
 */
export type VendorBulkActionResult = {
  succeeded: number;
  skipped: number;
  failed: number;
};
