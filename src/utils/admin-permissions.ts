/**
 * Role-based access for the admin app.
 *
 * SUPER_ADMIN — full access (settings + everything else)
 * ADMIN       — same as Super Admin except Settings; can manage Admin/Support users
 * SUPPORT     — support dashboard, support tickets, read vendors/ratings, own profile
 */
import type { AdminRole } from "@/types/auth";

export type AdminPermission =
  | "dashboard.full"
  | "dashboard.support"
  | "vendors.read"
  | "vendors.write"
  | "categories.manage"
  | "ratings.read"
  | "ratings.write"
  | "support.manage"
  | "analytics.view"
  | "audit.view"
  | "internal_users.manage"
  | "settings.manage"
  | "profile.manage"
  | "data.export";

const ALL_PERMISSIONS: AdminPermission[] = [
  "dashboard.full",
  "dashboard.support",
  "vendors.read",
  "vendors.write",
  "categories.manage",
  "ratings.read",
  "ratings.write",
  "support.manage",
  "analytics.view",
  "audit.view",
  "internal_users.manage",
  "settings.manage",
  "profile.manage",
  "data.export",
];

const ROLE_PERMISSIONS: Record<AdminRole, ReadonlySet<AdminPermission>> = {
  SUPER_ADMIN: new Set(ALL_PERMISSIONS),
  ADMIN: new Set(ALL_PERMISSIONS.filter((p) => p !== "settings.manage")),
  SUPPORT: new Set([
    "dashboard.support",
    "vendors.read",
    "ratings.read",
    "support.manage",
    "profile.manage",
  ]),
};

export function hasPermission(role: AdminRole, permission: AdminPermission) {
  return ROLE_PERMISSIONS[role].has(permission);
}

export function hasAnyPermission(
  role: AdminRole,
  permissions: AdminPermission[],
) {
  return permissions.some((permission) => hasPermission(role, permission));
}

/** Sidebar / account-menu visibility for a route prefix. */
export function canSeeNavHref(role: AdminRole, href: string) {
  if (href === "/admin") return true;
  if (href.startsWith("/admin/vendors")) return hasPermission(role, "vendors.read");
  if (href.startsWith("/admin/categories")) {
    return hasPermission(role, "categories.manage");
  }
  if (href.startsWith("/admin/ratings")) return hasPermission(role, "ratings.read");
  if (href.startsWith("/admin/support")) {
    return hasPermission(role, "support.manage");
  }
  if (href.startsWith("/admin/analytics")) {
    return hasPermission(role, "analytics.view");
  }
  if (href.startsWith("/admin/audit")) return hasPermission(role, "audit.view");
  if (href.startsWith("/admin/internal-users")) {
    return hasPermission(role, "internal_users.manage");
  }
  if (href.startsWith("/admin/settings")) {
    return hasPermission(role, "settings.manage");
  }
  if (href.startsWith("/admin/profile")) {
    return hasPermission(role, "profile.manage");
  }
  return false;
}

/**
 * Server-side route guard for dashboard paths.
 * Returns false when the signed-in role must be redirected away.
 */
export function canAccessAdminPath(role: AdminRole, pathname: string) {
  if (pathname === "/admin" || pathname === "/admin/") return true;

  if (
    pathname.startsWith("/admin/vendors/new") ||
    /\/admin\/vendors\/[^/]+\/edit(?:\/|$)/.test(pathname)
  ) {
    return hasPermission(role, "vendors.write");
  }
  if (pathname.startsWith("/admin/vendors")) {
    return hasPermission(role, "vendors.read");
  }
  if (pathname.startsWith("/admin/categories")) {
    return hasPermission(role, "categories.manage");
  }
  if (pathname.startsWith("/admin/ratings")) {
    return hasPermission(role, "ratings.read");
  }
  if (pathname.startsWith("/admin/support")) {
    return hasPermission(role, "support.manage");
  }
  if (pathname.startsWith("/admin/analytics")) {
    return hasPermission(role, "analytics.view");
  }
  if (pathname.startsWith("/admin/audit")) {
    return hasPermission(role, "audit.view");
  }
  if (pathname.startsWith("/admin/internal-users")) {
    return hasPermission(role, "internal_users.manage");
  }
  if (pathname.startsWith("/admin/settings")) {
    return hasPermission(role, "settings.manage");
  }
  if (pathname.startsWith("/admin/profile") || pathname.startsWith("/admin/users")) {
    return hasPermission(role, "profile.manage");
  }

  // Unknown admin paths: only full dashboard roles
  return hasPermission(role, "dashboard.full");
}
