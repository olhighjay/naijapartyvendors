/**
 * Shared authentication types used by NextAuth callbacks and admin UI.
 */

/**
 * Roles an administrator can have in the database / JWT.
 * - SUPER_ADMIN: seeded only; full access
 * - ADMIN: day-to-day vendor/category/rating management
 * - SUPPORT: internal support role (same app access as ADMIN for now)
 */
export type AdminRole = "SUPER_ADMIN" | "ADMIN" | "SUPPORT";

/**
 * Safe snapshot of a signed-in admin for server components and headers.
 * Never includes the password hash.
 */
export type AuthAdmin = {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  avatarPath: string | null;
};
