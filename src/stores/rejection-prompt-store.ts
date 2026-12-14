/**
 * Global rejection-reason prompt store (Zustand).
 *
 * Opens a modal with an optional textarea. Usage:
 *
 * ```ts
 * const askRejectionReason = useRejectionPromptStore((s) => s.askRejectionReason);
 * const reason = await askRejectionReason({ title: "Reject listing", message: "…" });
 * if (reason === null) return; // cancelled
 * // reason may be "" when the admin left the textarea blank
 * ```
 *
 * RejectionPromptDialog (in AppProviders) shows the modal and settles the Promise.
 */
"use client";

import { create } from "zustand";
import type { RejectionPromptRequest } from "@/types/rejection-prompt";

type RejectionPromptState = {
  open: boolean;
  request: RejectionPromptRequest | null;
  /** Settles when the admin confirms (string) or cancels (null). */
  resolve: ((reason: string | null) => void) | null;

  askRejectionReason: (request: RejectionPromptRequest) => Promise<string | null>;
  closeRejectionPrompt: (reason: string | null) => void;
};

export const useRejectionPromptStore = create<RejectionPromptState>((set, get) => ({
  open: false,
  request: null,
  resolve: null,

  askRejectionReason: (request) =>
    new Promise<string | null>((resolve) => {
      set({ open: true, request, resolve });
    }),

  closeRejectionPrompt: (reason) => {
    const { resolve } = get();
    resolve?.(reason);
    set({ open: false, request: null, resolve: null });
  },
}));
