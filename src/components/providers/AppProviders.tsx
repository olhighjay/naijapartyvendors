/**
 * Root client providers mounted once in `app/layout.tsx`.
 *
 * Renders page content, then overlays that must exist on every route:
 * - ToastViewport           → success/error/info messages
 * - ConfirmDialog           → modal confirmations (delete, approve, …)
 * - RejectionPromptDialog   → optional rejection-reason textarea
 * - CategoryEditDialog      → edit category form modal
 * - CategoryViewDialog      → read-only category details modal
 * - InviteInternalUserDialog → invite Admin/Support modal
 *
 * Overlays read from Zustand stores, so any Client Component can trigger them.
 */
"use client";

import { CategoryEditDialog } from "@/components/ui/CategoryEditDialog";
import { CategoryViewDialog } from "@/components/ui/CategoryViewDialog";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { InviteInternalUserDialog } from "@/components/ui/InviteInternalUserDialog";
import { RejectionPromptDialog } from "@/components/ui/RejectionPromptDialog";
import { ToastViewport } from "@/components/ui/ToastViewport";

/**
 * @param children - The rest of the Next.js app tree
 */
export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <ToastViewport />
      <ConfirmDialog />
      <RejectionPromptDialog />
      <CategoryViewDialog />
      <CategoryEditDialog />
      <InviteInternalUserDialog />
    </>
  );
}
