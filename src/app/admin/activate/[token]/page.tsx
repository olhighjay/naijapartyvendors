/**
 * Invite activation: set first password via emailed token.
 */
import { SetPasswordForm } from "@/components/admin/SetPasswordForm";
import { BrandMark } from "@/components/public/BrandMark";
import { activateAdminInviteAction } from "@/app/actions/admins-admin";
import { getSettings } from "@/services/settings";

export const dynamic = "force-dynamic";

export default async function AdminActivatePage({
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
          title="Activate your account"
          description="Choose a password to finish setting up your admin access."
          submitLabel="Activate account"
          pendingLabel="Activating…"
          successMessage="Account activated. You can sign in now."
          onSubmit={activateAdminInviteAction}
        />
      </div>
    </div>
  );
}
