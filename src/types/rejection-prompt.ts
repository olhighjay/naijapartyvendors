/**
 * Payload for the global rejection-reason modal.
 *
 * @property title         - Heading shown at the top of the dialog
 * @property message       - Short helper text under the title
 * @property confirmLabel  - Primary button label (default “Reject”)
 * @property cancelLabel   - Cancel button label (default “Cancel”)
 * @property placeholder   - Optional textarea placeholder
 */
export type RejectionPromptRequest = {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  placeholder?: string;
};
