/**
 * Map the current admin pathname to page title + breadcrumb trail.
 * Keeps header copy in one place so AdminPageHeader stays presentational.
 */
import type { AdminBreadcrumbItem, AdminPageHeaderMeta } from "@/types/admin-breadcrumb";

function trail(...items: AdminBreadcrumbItem[]): AdminBreadcrumbItem[] {
  return items;
}

/**
 * @param pathname - Next.js pathname (e.g. `/admin/vendors/abc`)
 * @param isSuperAdmin - Whether the signed-in admin is a Super Admin (affects Users title)
 */
export function resolveAdminPageHeader(
  pathname: string,
  isSuperAdmin: boolean,
): AdminPageHeaderMeta {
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
      addHref: "/admin/vendors/new",
      addLabel: "+ Add New",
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
      addHref: "/admin/categories/new",
      addLabel: "+ Add New",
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
      addAction: "invite-internal-user",
      addLabel: "+ Add New",
    };
  }

  if (pathname.startsWith("/admin/users")) {
    // Legacy path — header still needs a label while redirect runs
    return {
      title: isSuperAdmin ? "Internal Users" : "Profile",
      breadcrumbs: trail({
        label: isSuperAdmin ? "Internal Users" : "Profile",
      }),
    };
  }

  return {
    title: "Admin",
    breadcrumbs: trail({ label: "Admin" }),
  };
}
