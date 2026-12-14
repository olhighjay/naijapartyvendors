/**
 * Global toast notification store (Zustand).
 *
 * Any Client Component can call `useToastStore.getState().showToast(...)`
 * or `const showToast = useToastStore((s) => s.showToast)` to flash a message.
 * ToastViewport (mounted in AppProviders) renders the list.
 */
"use client";

import { create } from "zustand";
import type { ToastMessage, ToastTone } from "@/types/toast";

/** Shape of the Zustand store */
type ToastStore = {
  /** Currently visible toasts (bottom of screen) */
  toasts: ToastMessage[];
  /**
   * Show a toast, then auto-dismiss after ~4.5s.
   * @param message - Text shown to the user
   * @param tone    - Visual style: success | error | info (default info)
   */
  showToast: (message: string, tone?: ToastTone) => void;
  /**
   * Remove a toast immediately (e.g. user clicked dismiss).
   * @param id - ToastMessage.id
   */
  dismissToast: (id: string) => void;
};

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],

  showToast: (message, tone = "info") => {
    // Unique-enough id for React keys + dismiss targeting
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    // Append to the list (immutable update — required by Zustand/React)
    set((state) => ({
      toasts: [...state.toasts, { id, message, tone }],
    }));

    // Auto-remove after 4.5 seconds
    window.setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((toast) => toast.id !== id),
      }));
    }, 4500);
  },

  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((toast) => toast.id !== id),
    })),
}));
