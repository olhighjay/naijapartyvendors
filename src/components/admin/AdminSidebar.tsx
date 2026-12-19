"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logoutFormAction } from "@/app/actions/form-wrappers";
import { useAdminAttention } from "@/components/admin/admin-attention";
import { AdminNavBadge } from "@/components/admin/AdminNavBadge";
import { useAdminNav } from "@/components/admin/admin-nav";
import { AdminAvatar } from "@/components/admin/AdminAvatar";
import type { AuthAdmin } from "@/types/auth";
import { canSeeNavHref } from "@/utils/admin-permissions";

type NavItem = {
  href: string;
  label: string;
  icon:
    | "home"
    | "vendors"
    | "categories"
    | "ratings"
    | "analytics"
    | "settings"
    | "profile"
    | "users"
    | "support"
    | "audit";
  match?: "exact" | "prefix";
};

const primaryLinks: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: "home", match: "exact" },
  { href: "/admin/vendors", label: "Vendors", icon: "vendors", match: "prefix" },
  { href: "/admin/categories", label: "Categories", icon: "categories", match: "prefix" },
  { href: "/admin/ratings", label: "Ratings", icon: "ratings", match: "prefix" },
  { href: "/admin/support", label: "Support", icon: "support", match: "prefix" },
  { href: "/admin/analytics", label: "Analytics", icon: "analytics", match: "prefix" },
  { href: "/admin/audit", label: "Audit trail", icon: "audit", match: "prefix" },
  {
    href: "/admin/internal-users",
    label: "Internal Users",
    icon: "users",
    match: "prefix",
  },
  { href: "/admin/settings", label: "Settings", icon: "settings", match: "prefix" },
];

const secondaryLinks: NavItem[] = [
  { href: "/admin/profile", label: "Profile", icon: "profile", match: "prefix" },
];

function NavIcon({ name, className }: { name: NavItem["icon"]; className?: string }) {
  const common = `h-5 w-5 shrink-0 ${className ?? ""}`.trim();
  switch (name) {
    case "home":
      return (
        <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5Z" strokeLinejoin="round" />
        </svg>
      );
    case "vendors":
      return (
        <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="9" cy="8" r="3" />
          <circle cx="16.5" cy="9" r="2.5" />
          <path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5S14 16 14.5 19" strokeLinecap="round" />
          <path d="M14 14.5c1.6-.7 3.4-.5 4.8.8" strokeLinecap="round" />
        </svg>
      );
    case "categories":
      return (
        <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M8 4h10a2 2 0 0 1 2 2v14l-3-2-3 2-3-2-3 2V6a2 2 0 0 1 2-2Z" strokeLinejoin="round" />
          <path d="M8 4a2 2 0 0 0-2 2v14" strokeLinecap="round" />
          <path d="M11 9h6M11 13h6" strokeLinecap="round" />
        </svg>
      );
    case "ratings":
      return (
        <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="1.8">
          <path
            d="M12 3.5 14.4 9h5.8l-4.7 3.5 1.8 5.7L12 15.2 6.7 18.2l1.8-5.7L3.8 9h5.8L12 3.5Z"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "analytics":
      return (
        <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M7 15.5 10.5 11l3 3L17 9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "settings":
      return (
        <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="3" />
          <path d="M12 3.5v2.2M12 18.3v2.2M4.9 6.4l1.6 1.6M17.5 16l1.6 1.6M3.5 12h2.2M18.3 12h2.2M4.9 17.6l1.6-1.6M17.5 8l1.6-1.6" strokeLinecap="round" />
        </svg>
      );
    case "profile":
      return (
        <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="8" r="3.2" />
          <path d="M5 19.5c1-3.5 3.4-5 7-5s6 1.5 7 5" strokeLinecap="round" />
        </svg>
      );
    case "users":
      return (
        <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="9" cy="8" r="3" />
          <circle cx="16.5" cy="9" r="2.5" />
          <path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5S14 16 14.5 19" strokeLinecap="round" />
          <path d="M14 14.5c1.6-.7 3.4-.5 4.8.8" strokeLinecap="round" />
        </svg>
      );
    case "support":
      return (
        <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m4 7 8 6 8-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "audit":
      return (
        <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M8 4h9a2 2 0 0 1 2 2v14l-2.5-1.8L14 20l-2.5-1.8L9 20l-2.5-1.8L4 20V6a2 2 0 0 1 2-2h2Z" strokeLinejoin="round" />
          <path d="M9 9h7M9 13h7M9 17h4" strokeLinecap="round" />
        </svg>
      );
  }
}

function isActive(pathname: string, item: NavItem) {
  if (item.href.startsWith("mailto:")) return false;
  if (item.match === "exact") return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function AdminSidebar({ admin }: { admin: AuthAdmin }) {
  const pathname = usePathname();
  const { open, setOpen } = useAdminNav();
  const attention = useAdminAttention();
  const [collapsed, setCollapsed] = useState(false);

  function badgeCount(href: string) {
    if (href === "/admin/vendors") return attention.vendorsPendingReview;
    if (href === "/admin/support") return attention.supportAwaiting;
    if (href === "/admin/ratings") {
      return pathname === "/admin/ratings" ? 0 : attention.ratingsUnread;
    }
    return 0;
  }
  const primary = primaryLinks.filter((link) => canSeeNavHref(admin.role, link.href));
  const secondary = secondaryLinks.filter((link) => canSeeNavHref(admin.role, link.href));

  return (
    <>
    {open ? (
      <button
        type="button"
        className="fixed inset-0 z-40 bg-[#1a1f2e]/40 lg:hidden"
        aria-label="Close navigation"
        onClick={() => setOpen(false)}
      />
    ) : null}
    <aside
      className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-[min(86vw,280px)] shrink-0 flex-col overflow-y-auto bg-[#fff9ef] transition-transform duration-200 lg:static lg:z-auto lg:translate-x-0 lg:transition-[width] ${
        open ? "translate-x-0" : "-translate-x-full"
      } ${collapsed ? "lg:w-[84px]" : "lg:w-[260px]"}`}
    >
      <div className={`flex items-center justify-between gap-2 px-4 pt-5 ${collapsed ? "lg:justify-center lg:px-3" : ""}`}>
        <Link
          href="/admin"
          title="Admin"
          className="flex min-w-0 items-center gap-2"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo.png"
            alt="Naija Party Vendors"
            width={36}
            height={36}
            className="h-9 w-9 shrink-0 object-contain"
          />
          <span
            className={`truncate text-sm font-semibold text-primary ${
              collapsed ? "lg:hidden" : ""
            }`}
          >
            Admin
          </span>
        </Link>
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#7a748c] transition hover:bg-white lg:hidden"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="hidden h-9 w-9 items-center justify-center rounded-lg bg-[#3b3354] text-white shadow-sm transition hover:bg-[#2f2944] lg:flex"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <svg
            viewBox="0 0 24 24"
            className={`h-4 w-4 transition-transform ${collapsed ? "rotate-180" : ""}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
          >
            <path d="M14.5 6 9 12l5.5 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <nav className={`mt-6 flex flex-1 flex-col gap-1.5 px-4 ${collapsed ? "lg:px-3" : ""}`}>
        {primary.map((link) => {
          const active = isActive(pathname, link);
          const count = badgeCount(link.href);
          return (
            <Link
              key={link.href}
              href={
                count > 0 && link.href === "/admin/vendors"
                  ? "/admin/vendors?status=pending_review"
                  : count > 0 && link.href === "/admin/support"
                    ? "/admin/support?status=AWAITING_SUPPORT"
                    : link.href
              }
              title={collapsed ? link.label : undefined}
              className={`relative flex items-center gap-3 rounded-xl px-3 py-3 transition ${
                collapsed ? "lg:justify-center lg:px-2" : ""
              } ${
                active
                  ? "bg-white font-semibold text-primary shadow-[0_1px_2px_rgba(26,31,46,0.04)]"
                  : "text-[#7a748c] hover:bg-white/60 hover:text-[#4f4963]"
              }`}
            >
              {active ? (
                <span className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-primary" aria-hidden />
              ) : null}
              <NavIcon name={link.icon} />
              <span className={`min-w-0 truncate text-sm ${collapsed ? "lg:hidden" : ""}`}>{link.label}</span>
              <span className={`ml-auto shrink-0 ${collapsed ? "lg:hidden" : ""}`}>
                <AdminNavBadge count={count} />
              </span>
              {collapsed ? (
                <span className="hidden lg:inline">
                  <AdminNavBadge count={count} collapsed />
                </span>
              ) : null}
            </Link>
          );
        })}

        <div className="mt-auto space-y-1.5 pt-8">
          {secondary.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              title={collapsed ? link.label : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-3 text-[#7a748c] transition hover:bg-white/60 hover:text-[#4f4963] ${
                collapsed ? "lg:justify-center lg:px-2" : ""
              } ${isActive(pathname, link) ? "bg-white font-semibold text-primary" : ""}`}
            >
              <NavIcon name={link.icon} />
              <span className={`text-sm ${collapsed ? "lg:hidden" : ""}`}>{link.label}</span>
            </Link>
          ))}
        </div>
      </nav>

      <div className={`mt-4 border-t border-[#ebe4d6] px-4 py-4 ${collapsed ? "lg:px-3" : ""}`}>
        <div className={`flex items-center gap-3 ${collapsed ? "lg:justify-center lg:gap-0" : ""}`}>
          <AdminAvatar name={admin.name} avatarPath={admin.avatarPath} size="md" />
          <div className={`min-w-0 flex-1 ${collapsed ? "lg:hidden" : ""}`}>
            <p className="truncate text-sm font-semibold text-[#2f2944]">{admin.name}</p>
            <p className="truncate text-xs text-[#8a849c]">{admin.email}</p>
          </div>
        </div>
        <form action={logoutFormAction} className={`mt-3 ${collapsed ? "lg:flex lg:justify-center" : ""}`}>
          <button
            type="submit"
            className="px-1 py-1 text-xs font-medium text-[#8a849c] transition hover:text-primary"
            title="Sign out"
          >
            <span className={collapsed ? "lg:hidden" : ""}>Sign out</span>
            {collapsed ? <span className="hidden lg:inline">Out</span> : null}
          </button>
        </form>
      </div>
    </aside>
    </>
  );
}
