/**
 * Forgot-password completion: set a new password via emailed token.
 */
import { SetPasswordForm } from "@/components/admin/SetPasswordForm";
import { BrandMark } from "@/components/public/BrandMark";
import { resetPasswordWithTokenAction } from "@/app/actions/admins-admin";
import { getSettings } from "@/services/settings";

export const dynamic = "force-dynamic";

export default async function AdminResetPasswordPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token: rawToken } = await params;
  const token = decodeURIComponent(rawToken);
  const settings = await getSettings();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <BrandMark siteName={settings.siteName} href="/" />
        </div>
        <SetPasswordForm
          token={token}
          title="Set a new password"
          description="Choose a new password for your admin account."
          submitLabel="Update password"
          pendingLabel="Updating…"
          successMessage="Password updated. You can sign in now."
          onSubmit={resetPasswordWithTokenAction}
        />
      </div>
    </div>
  );
}
