import { headers } from "next/headers";
import { AdminAttentionProvider } from "@/components/admin/admin-attention";
import { AdminIdleLogout } from "@/components/admin/AdminIdleLogout";
import { AdminNavProvider } from "@/components/admin/admin-nav";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminScrollLock } from "@/components/admin/AdminScrollLock";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { requireAdmin } from "@/lib/auth";
import {
  getAdminAttention,
  markRatingsPageSeen,
} from "@/services/admin-attention";

export const dynamic = "force-dynamic";

export default async function AdminDashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const admin = await requireAdmin();
  const pathname = (await headers()).get("x-pathname") ?? "";
  if (pathname === "/admin/ratings") {
    await markRatingsPageSeen(admin);
  }
  const attention = await getAdminAttention(admin);

  return (
    // overflow-clip (not hidden): scrollIntoView must not treat this shell as a
    // scrollport — that was dragging sidebar/header off-screen on long forms.
    <AdminNavProvider>
      <AdminAttentionProvider initial={attention}>
        <div className="admin-shell fixed inset-0 flex max-w-[100vw] overflow-clip bg-admin-bg">
          <AdminIdleLogout />
          <AdminScrollLock />
          <AdminSidebar admin={admin} />
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-clip bg-white">
            <AdminPageHeader admin={admin} />
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 lg:p-8">
              {children}
            </div>
          </div>
        </div>
      </AdminAttentionProvider>
    </AdminNavProvider>
  );
}
