/**
 * Server-side helpers for “who is the current admin?”.
 *
 * Prefer these over calling `auth()` directly in pages/actions:
 * they re-check the database so a disabled/demoted admin loses access immediately
 * even if their JWT cookie is still valid.
 */
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/services/db";
import type { AuthAdmin } from "@/types/auth";
import {
  canAccessAdminPath,
  hasPermission,
  type AdminPermission,
} from "@/utils/admin-permissions";
import { DomainError } from "@/utils/errors";

// Re-export so callers can import the type from this module if they prefer
export type { AuthAdmin } from "@/types/auth";

/** Path of the admin login page */
const LOGIN_PATH = "/admin/login";

/**
 * Build a login URL, optionally remembering where the user wanted to go.
 *
 * @param nextPath - Optional path to return to after login (e.g. `/admin/vendors`)
 * @returns `/admin/login` or `/admin/login?next=...`
 *
 * Security: only allows same-site `/admin...` paths so `next` cannot open an external site.
 */
function loginUrl(nextPath?: string) {
  // Must start with /admin and must not be a protocol-relative URL like //evil.com
  if (nextPath && nextPath.startsWith("/admin") && !nextPath.startsWith("//")) {
    return `${LOGIN_PATH}?next=${encodeURIComponent(nextPath)}`;
  }
  return LOGIN_PATH;
}

/**
 * Load the signed-in administrator from the JWT + database.
 *
 * @returns AuthAdmin if there is a valid, ACTIVE admin session; otherwise `null`
 */
export async function getCurrentAdmin(): Promise<AuthAdmin | null> {
  // Read the NextAuth session cookie (null if not logged in)
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;

  // Always re-fetch from DB — cookie alone is not enough (status/role may have changed)
  const admin = await prisma.adminUser.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      status: true,
      avatarPath: true,
    },
  });

  // Missing row or DISABLED → treat as logged out
  if (!admin || admin.status !== "ACTIVE") return null;

  return {
    id: admin.id,
    email: admin.email,
    name: admin.name,
    role: admin.role,
    avatarPath: admin.avatarPath,
  };
}

/**
 * Require any active administrator. Redirects to login if missing.
 *
 * @param nextPath - Optional path to bounce back to after successful login
 * @returns The current AuthAdmin (never null — redirects instead)
 */
export async function requireAdmin(nextPath?: string): Promise<AuthAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) redirect(loginUrl(nextPath));
  return admin;
}

/**
 * Require a SUPER_ADMIN. Regular ADMIN users are sent to `/admin`.
 *
 * @param nextPath - Optional return path for the login redirect if not signed in
 * @returns The current AuthAdmin when role is SUPER_ADMIN
 */
export async function requireSuperAdmin(nextPath?: string): Promise<AuthAdmin> {
  const admin = await requireAdmin(nextPath);
  if (admin.role !== "SUPER_ADMIN") redirect("/admin");
  return admin;
}

/**
 * Require a specific permission. Missing permission → redirect to `/admin`.
 */
export async function requirePermission(
  permission: AdminPermission,
  nextPath?: string,
): Promise<AuthAdmin> {
  const admin = await requireAdmin(nextPath);
  if (!hasPermission(admin.role, permission)) redirect("/admin");
  return admin;
}

/**
 * For server actions: require a permission or throw a DomainError.
 */
export async function requirePermissionAction(
  permission: AdminPermission,
  nextPath?: string,
): Promise<AuthAdmin> {
  const admin = await requireAdmin(nextPath);
  if (!hasPermission(admin.role, permission)) {
    throw new DomainError("You do not have permission to do that.");
  }
  return admin;
}

/**
 * Guard a dashboard pathname for the signed-in role (redirect if denied).
 */
export async function requireAdminPathAccess(
  pathname: string,
  nextPath?: string,
): Promise<AuthAdmin> {
  const admin = await requireAdmin(nextPath ?? pathname);
  if (!canAccessAdminPath(admin.role, pathname)) redirect("/admin");
  return admin;
}
