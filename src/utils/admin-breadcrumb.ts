/**
 * Map the current admin pathname to header Add CTAs.
 * Page titles live on the pages themselves, so the navbar does not repeat them.
 */
import type { AdminRole } from "@/types/auth";
import type { AdminPageHeaderMeta } from "@/types/admin-breadcrumb";
import { hasPermission } from "@/utils/admin-permissions";

/**
 * @param pathname - Next.js pathname (e.g. `/admin/vendors/abc`)
 * @param role - Signed-in admin role (controls Add CTAs)
 */
export function resolveAdminPageHeader(
  pathname: string,
  role: AdminRole,
): AdminPageHeaderMeta {
  const canWriteVendors = hasPermission(role, "vendors.write");
  const canManageCategories = hasPermission(role, "categories.manage");
  const canManageInternalUsers = hasPermission(role, "internal_users.manage");

  if (pathname.startsWith("/admin/vendors/new")) {
    return {};
  }

  if (/^\/admin\/vendors\/[^/]+\/edit$/.test(pathname)) {
    return {};
  }

  if (/^\/admin\/vendors\/[^/]+$/.test(pathname)) {
    return {};
  }

  if (pathname.startsWith("/admin/vendors") && canWriteVendors) {
    return { addHref: "/admin/vendors/new", addLabel: "+ Add New" };
  }

  if (pathname.startsWith("/admin/categories/new")) {
    return {};
  }

  if (pathname.startsWith("/admin/categories") && canManageCategories) {
    return { addHref: "/admin/categories/new", addLabel: "+ Add New" };
  }

  if (pathname.startsWith("/admin/internal-users") && canManageInternalUsers) {
    return { addAction: "invite-internal-user", addLabel: "+ Add New" };
  }

  return {};
}
