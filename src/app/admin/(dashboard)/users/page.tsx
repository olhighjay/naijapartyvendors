/**
 * Legacy /admin/users route — send Super Admins to Internal Users,
 * everyone else to their Profile.
 */
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";

export default async function AdminUsersRedirectPage() {
  const admin = await requireAdmin();
  if (admin.role === "SUPER_ADMIN") redirect("/admin/internal-users");
  redirect("/admin/profile");
}
