/**
 * Top bar for every admin dashboard page: mobile nav toggle, optional Add CTA,
 * a desktop link back to the public website, notifications, and the signed-in admin avatar.
 * On small screens the website link lives in the account menu instead.
 */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAdminNav } from "@/components/admin/admin-nav";
import { AdminAccountMenu } from "@/components/admin/AdminAccountMenu";
import { AdminNotificationsBell } from "@/components/admin/AdminNotificationsBell";
import type { AuthAdmin } from "@/types/auth";
import { resolveAdminPageHeader } from "@/utils/admin-breadcrumb";
import { useInviteInternalUserDialogStore } from "@/stores/invite-internal-user-dialog-store";

const addButtonClass =
  "inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90";

const viewWebsiteClass =
  "hidden h-10 items-center justify-center gap-1.5 rounded-lg border border-[#efe9dc] bg-white px-3 text-sm font-semibold text-[#4f4963] transition hover:bg-[#f5f2ea] hover:text-primary sm:inline-flex";

export function AdminPageHeader({ admin }: { admin: AuthAdmin }) {
  const pathname = usePathname();
  const { open, toggle } = useAdminNav();
  const openInviteInternalUser = useInviteInternalUserDialogStore(
    (state) => state.openInviteInternalUser,
  );
  const { addHref, addAction, addLabel } = resolveAdminPageHeader(
    pathname,
    admin.role,
  );

  const label = addLabel ?? "+ Add New";

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#efe9dc] bg-white px-4 py-4 sm:px-6 lg:px-8">
      <div className="flex min-w-0 shrink-0 items-center gap-2 sm:flex-1 sm:shrink">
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
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className={viewWebsiteClass}
          title="Visit website"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path
              d="M14 5h5v5M19 5l-8 8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M11 6H7a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-4"
              strokeLinecap="round"
            />
          </svg>
          Visit website
        </Link>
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
        <AdminNotificationsBell />
        <AdminAccountMenu admin={admin} />
      </div>
    </header>
  );
}
