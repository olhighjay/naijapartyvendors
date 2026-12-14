/**
 * Global confirmation dialog store (Zustand).
 *
 * Replaces `window.confirm`. Usage:
 *
 * ```ts
 * const askConfirmation = useConfirmDialogStore((s) => s.askConfirmation);
 * const ok = await askConfirmation({ title: "Delete?", message: "…", tone: "danger" });
 * if (!ok) return;
 * ```
 *
 * ConfirmDialog (in AppProviders) shows the modal and calls `closeConfirmDialog`.
 */
"use client";

import { create } from "zustand";
import type { ConfirmDialogRequest } from "@/types/confirm-dialog";

type ConfirmDialogState = {
  /** Whether the modal is visible */
  open: boolean;
  /** Copy/labels for the open dialog; null when closed */
  request: ConfirmDialogRequest | null;
  /**
   * Promise resolver for the current `askConfirmation` call.
   * Stored so the Confirm / Cancel buttons can settle the Promise.
   */
  resolve: ((confirmed: boolean) => void) | null;

  /**
   * Open the dialog and wait for the user’s choice.
   * @param request - Title, message, button labels, optional danger tone
   * @returns Promise that resolves to `true` (confirmed) or `false` (cancelled)
   */
  askConfirmation: (request: ConfirmDialogRequest) => Promise<boolean>;

  /**
   * Close the dialog and resolve the pending Promise.
   * @param confirmed - true if user clicked Confirm, false if Cancel / backdrop
   */
  closeConfirmDialog: (confirmed: boolean) => void;
};

export const useConfirmDialogStore = create<ConfirmDialogState>((set, get) => ({
  open: false,
  request: null,
  resolve: null,

  askConfirmation: (request) =>
    // Return a Promise that stays pending until closeConfirmDialog runs
    new Promise<boolean>((resolve) => {
      set({ open: true, request, resolve });
    }),

  closeConfirmDialog: (confirmed) => {
    // Settle the Promise that askConfirmation returned
    const { resolve } = get();
    resolve?.(confirmed);
    // Reset store so the modal unmounts / hides
    set({ open: false, request: null, resolve: null });
  },
}));
