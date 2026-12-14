import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { BrandMark } from "@/components/public/BrandMark";
import { getCurrentAdmin } from "@/lib/auth";
import { getSettings } from "@/services/settings";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const admin = await getCurrentAdmin();
  if (admin) redirect("/admin");
  const settings = await getSettings();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 shadow-sm">
        <BrandMark siteName={settings.siteName} href="/" />
        <h1 className="mt-6 font-display text-3xl font-semibold">Admin sign in</h1>
        <p className="mt-2 text-sm text-muted">
          For platform administrators only.
        </p>
        <div className="mt-8">
          <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
