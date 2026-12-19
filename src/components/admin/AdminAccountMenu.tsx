/**
 * Header avatar dropdown: Settings, Profile, Support, Visit website (mobile), Logout.
 */
"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { logoutFormAction } from "@/app/actions/form-wrappers";
import { AdminAvatar } from "@/components/admin/AdminAvatar";
import type { AuthAdmin } from "@/types/auth";
import { canSeeNavHref } from "@/utils/admin-permissions";

const menuItemClass =
  "flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-foreground hover:bg-[#faf8f2]";

export function AdminAccountMenu({ admin }: { admin: AuthAdmin }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const canSettings = canSeeNavHref(admin.role, "/admin/settings");
  const canSupport = canSeeNavHref(admin.role, "/admin/support");

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function onLogout() {
    startTransition(async () => {
      await logoutFormAction();
    });
  }

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        className="inline-flex items-center gap-1 rounded-full py-0.5 pl-0.5 pr-1.5 outline-none ring-offset-2 transition hover:bg-[#f5f2ea] focus-visible:ring-2 focus-visible:ring-primary"
        aria-label="Account menu"
        aria-expanded={open}
        aria-haspopup="menu"
        title={admin.email}
        onClick={() => setOpen((value) => !value)}
      >
        <AdminAvatar name={admin.name} avatarPath={admin.avatarPath} size="md" />
        <svg
          viewBox="0 0 24 24"
          className={`h-4 w-4 shrink-0 text-[#7a748c] transition ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-[120] mt-2 w-52 overflow-hidden rounded-xl bg-white py-1 shadow-lg ring-1 ring-border"
        >
          <div className="border-b border-border/70 px-3 py-2">
            <p className="truncate text-sm font-semibold text-foreground">{admin.name}</p>
            <p className="truncate text-xs text-muted">{admin.email}</p>
          </div>

          {canSettings ? (
            <Link
              href="/admin/settings"
              role="menuitem"
              className={menuItemClass}
              onClick={() => setOpen(false)}
            >
              Settings
            </Link>
          ) : null}

          <Link
            href="/admin/profile"
            role="menuitem"
            className={menuItemClass}
            onClick={() => setOpen(false)}
          >
            Profile
          </Link>

          {canSupport ? (
            <Link
              href="/admin/support"
              role="menuitem"
              className={menuItemClass}
              onClick={() => setOpen(false)}
            >
              Support
            </Link>
          ) : null}

          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            role="menuitem"
            className={`${menuItemClass} sm:hidden`}
            onClick={() => setOpen(false)}
          >
            Visit website
          </Link>

          <div className="my-1 border-t border-border/70" />

          <button
            type="button"
            role="menuitem"
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[#E85A4F] hover:bg-red-50 disabled:opacity-50"
            disabled={pending}
            onClick={onLogout}
          >
            {pending ? "Signing out…" : "Logout"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
