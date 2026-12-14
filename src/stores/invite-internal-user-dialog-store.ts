/**
 * Global “invite internal user” modal store (Zustand).
 * AdminPageHeader Add New and InviteInternalUserDialog share this.
 */
"use client";

import { create } from "zustand";

type InviteInternalUserDialogState = {
  open: boolean;
  openInviteInternalUser: () => void;
  closeInviteInternalUser: () => void;
};

export const useInviteInternalUserDialogStore = create<InviteInternalUserDialogState>(
  (set) => ({
    open: false,
    openInviteInternalUser: () => set({ open: true }),
    closeInviteInternalUser: () => set({ open: false }),
  }),
);
