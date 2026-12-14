/**
 * Forgot password: enter email to receive a reset link.
 */
import { ForgotPasswordForm } from "@/components/admin/ForgotPasswordForm";
import { BrandMark } from "@/components/public/BrandMark";
import { getSettings } from "@/services/settings";

export const dynamic = "force-dynamic";

export default async function AdminForgotPasswordPage() {
  const settings = await getSettings();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 shadow-sm">
        <BrandMark siteName={settings.siteName} href="/" />
        <h1 className="mt-6 font-display text-3xl font-semibold">Forgot password</h1>
        <p className="mt-2 text-sm text-muted">
          Enter your admin email and we’ll send a link to set a new password.
        </p>
        <div className="mt-8">
          <ForgotPasswordForm />
        </div>
      </div>
    </div>
  );
}
