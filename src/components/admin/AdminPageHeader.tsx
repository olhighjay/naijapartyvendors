/**
 * Top bar for every admin dashboard page: breadcrumb trail, optional Add CTA,
 * notifications placeholder, and the signed-in admin avatar.
 */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAdminNav } from "@/components/admin/admin-nav";
import { AdminAccountMenu } from "@/components/admin/AdminAccountMenu";
import { AdminBreadcrumb } from "@/components/admin/AdminBreadcrumb";
import type { AuthAdmin } from "@/types/auth";
import { resolveAdminPageHeader } from "@/utils/admin-breadcrumb";
import { useInviteInternalUserDialogStore } from "@/stores/invite-internal-user-dialog-store";

const addButtonClass =
  "inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90";

export function AdminPageHeader({ admin }: { admin: AuthAdmin }) {
  const pathname = usePathname();
  const { open, toggle } = useAdminNav();
  const openInviteInternalUser = useInviteInternalUserDialogStore(
    (state) => state.openInviteInternalUser,
  );
  const { breadcrumbs, addHref, addAction, addLabel } = resolveAdminPageHeader(
    pathname,
    admin.role === "SUPER_ADMIN",
  );

  const label = addLabel ?? "+ Add New";

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#efe9dc] bg-white px-4 py-4 sm:px-6 lg:px-8">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <button
          type="button"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#7a748c] transition hover:bg-[#f5f2ea] lg:hidden"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          onClick={toggle}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
          </svg>
        </button>
        <AdminBreadcrumb items={breadcrumbs} />
      </div>
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {addHref ? (
          <Link href={addHref} className={addButtonClass}>
            {label}
          </Link>
        ) : null}
        {addAction === "invite-internal-user" ? (
          <button
            type="button"
            className={addButtonClass}
            onClick={() => openInviteInternalUser()}
          >
            {label}
          </button>
        ) : null}
        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-[#7a748c] transition hover:bg-[#f5f2ea]"
          aria-label="Notifications"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M6 9a6 6 0 1 1 12 0c0 7 3 7 3 7H3s3 0 3-7" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M10 19a2 2 0 0 0 4 0" strokeLinecap="round" />
          </svg>
        </button>
        <AdminAccountMenu admin={admin} />
      </div>
    </header>
  );
}
