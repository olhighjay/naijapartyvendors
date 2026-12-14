/**
 * Payload passed to `askConfirmation(...)` for the global confirm modal.
 *
 * @property title         - Bold heading at the top of the dialog
 * @property message       - Body text (can include newlines)
 * @property confirmLabel  - Confirm button text (default “Confirm”)
 * @property cancelLabel   - Cancel button text (default “Cancel”)
 * @property tone          - “danger” styles the confirm button as destructive (red)
 */
export type ConfirmDialogRequest = {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "default" | "danger";
};
