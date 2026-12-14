/**
 * Internal Users module (Super Admin): invite, suspend, or remove admins.
 */
import { InternalUsersTable } from "@/components/admin/InternalUsersTable";
import { requireSuperAdmin } from "@/lib/auth";
import { listAdmins } from "@/services/admins";

export default async function AdminInternalUsersPage() {
  const me = await requireSuperAdmin();
  const admins = await listAdmins();

  const rows = admins.map((admin) => ({
    id: admin.id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
    status: admin.status,
    avatarPath: admin.avatarPath,
    note: admin.note,
  }));

  return (
    <main>
      <div>
        <h2 className="font-display text-3xl font-semibold tracking-tight">
          Internal Users
        </h2>
        <p className="mt-1 text-muted">
          Invite administrators and support staff. Super Admin is seeded and cannot
          be added or removed here.
        </p>
      </div>

      <div className="mt-8">
        <InternalUsersTable admins={rows} currentAdminId={me.id} />
      </div>
    </main>
  );
}
