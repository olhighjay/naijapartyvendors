/**
 * Legacy /admin/users route — send managers to Internal Users,
 * everyone else to their Profile.
 */
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { hasPermission } from "@/utils/admin-permissions";

export default async function AdminUsersRedirectPage() {
  const admin = await requireAdmin();
  if (hasPermission(admin.role, "internal_users.manage")) {
    redirect("/admin/internal-users");
  }
  redirect("/admin/profile");
}
