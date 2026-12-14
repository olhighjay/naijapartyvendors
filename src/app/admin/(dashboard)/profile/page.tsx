/**
 * Logged-in admin’s own profile: details, password, profile picture.
 */
import { AdminChangePasswordForm } from "@/components/admin/AdminChangePasswordForm";
import { AdminProfileForm } from "@/components/admin/AdminProfileForm";
import { requireAdmin } from "@/lib/auth";

export default async function AdminProfilePage() {
  const admin = await requireAdmin();

  return (
    <main className="mx-auto max-w-2xl">
      <h2 className="font-display text-3xl font-semibold tracking-tight">
        Profile
      </h2>
      <p className="mt-1 text-muted">
        Manage your account details, password, and profile picture.
      </p>

      <div className="mt-8 space-y-8">
        <AdminProfileForm admin={admin} />
        <AdminChangePasswordForm />
      </div>
    </main>
  );
}
