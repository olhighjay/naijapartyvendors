/**
 * Map the current admin pathname to page title + breadcrumb trail.
 * Keeps header copy in one place so AdminPageHeader stays presentational.
 */
import type { AdminRole } from "@/types/auth";
import type { AdminBreadcrumbItem, AdminPageHeaderMeta } from "@/types/admin-breadcrumb";
import { hasPermission } from "@/utils/admin-permissions";

function trail(...items: AdminBreadcrumbItem[]): AdminBreadcrumbItem[] {
  return items;
}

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

  if (pathname === "/admin") {
    return {
      title: "Dashboard",
      breadcrumbs: trail({ label: "Dashboard" }),
    };
  }

  if (pathname.startsWith("/admin/vendors/new")) {
    return {
      title: "Add Vendor",
      breadcrumbs: trail(
        { label: "Vendors", href: "/admin/vendors" },
        { label: "Add Vendor" },
      ),
    };
  }

  const editMatch = pathname.match(/^\/admin\/vendors\/([^/]+)\/edit$/);
  if (editMatch) {
    const vendorId = editMatch[1];
    return {
      title: "Edit Vendor",
      breadcrumbs: trail(
        { label: "Vendors", href: "/admin/vendors" },
        { label: "Vendor Details", href: `/admin/vendors/${vendorId}` },
        { label: "Edit Vendor" },
      ),
    };
  }

  const detailMatch = pathname.match(/^\/admin\/vendors\/([^/]+)$/);
  if (detailMatch) {
    return {
      title: "Vendor Details",
      breadcrumbs: trail(
        { label: "Vendors", href: "/admin/vendors" },
        { label: "Vendor Details" },
      ),
    };
  }

  if (pathname.startsWith("/admin/vendors")) {
    return {
      title: "Vendors",
      breadcrumbs: trail({ label: "Vendors" }),
      ...(canWriteVendors
        ? { addHref: "/admin/vendors/new", addLabel: "+ Add New" }
        : {}),
    };
  }

  if (pathname.startsWith("/admin/categories/new")) {
    return {
      title: "Add Category",
      breadcrumbs: trail(
        { label: "Categories", href: "/admin/categories" },
        { label: "Add Category" },
      ),
    };
  }

  if (pathname.startsWith("/admin/categories")) {
    return {
      title: "Categories",
      breadcrumbs: trail({ label: "Categories" }),
      ...(canManageCategories
        ? { addHref: "/admin/categories/new", addLabel: "+ Add New" }
        : {}),
    };
  }

  if (pathname.startsWith("/admin/ratings")) {
    return {
      title: "Ratings",
      breadcrumbs: trail({ label: "Ratings" }),
    };
  }

  if (pathname.startsWith("/admin/analytics")) {
    return {
      title: "Google Analytics",
      breadcrumbs: trail({ label: "Google Analytics" }),
    };
  }

  if (pathname.startsWith("/admin/audit")) {
    return {
      title: "Audit trail",
      breadcrumbs: trail({ label: "Audit trail" }),
    };
  }

  if (pathname.startsWith("/admin/settings")) {
    return {
      title: "Settings",
      breadcrumbs: trail({ label: "Settings" }),
    };
  }

  if (pathname.startsWith("/admin/profile")) {
    return {
      title: "Profile",
      breadcrumbs: trail({ label: "Profile" }),
    };
  }

  if (pathname.startsWith("/admin/internal-users")) {
    return {
      title: "Internal Users",
      breadcrumbs: trail({ label: "Internal Users" }),
      ...(canManageInternalUsers
        ? { addAction: "invite-internal-user" as const, addLabel: "+ Add New" }
        : {}),
    };
  }

  if (pathname.startsWith("/admin/users")) {
    // Legacy path — header still needs a label while redirect runs
    return {
      title: canManageInternalUsers ? "Internal Users" : "Profile",
      breadcrumbs: trail({
        label: canManageInternalUsers ? "Internal Users" : "Profile",
      }),
    };
  }

  if (pathname.startsWith("/admin/support")) {
    return {
      title: "Support",
      breadcrumbs: trail({ label: "Support" }),
    };
  }

  return {
    title: "Admin",
    breadcrumbs: trail({ label: "Admin" }),
  };
}
