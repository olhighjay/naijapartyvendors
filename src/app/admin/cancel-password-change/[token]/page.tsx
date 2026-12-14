/**
 * Undo a recent password change via emailed cancel link.
 */
import Link from "next/link";
import { BrandMark } from "@/components/public/BrandMark";
import { cancelPasswordChangeAction } from "@/app/actions/admins-admin";
import { getSettings } from "@/services/settings";

export const dynamic = "force-dynamic";

export default async function CancelPasswordChangePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token: rawToken } = await params;
  const token = decodeURIComponent(rawToken);
  const settings = await getSettings();
  const result = await cancelPasswordChangeAction(token);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 shadow-sm">
        <BrandMark siteName={settings.siteName} href="/" />
        {result.ok ? (
          <>
            <h1 className="mt-6 font-display text-3xl font-semibold">
              Password restored
            </h1>
            <p className="mt-2 text-sm text-muted">
              Your previous password has been restored. You can sign in with it now.
            </p>
          </>
        ) : (
          <>
            <h1 className="mt-6 font-display text-3xl font-semibold">
              Link unavailable
            </h1>
            <p className="mt-2 text-sm text-muted">
              {result.error ??
                "This link is invalid, expired, or has already been used."}
            </p>
          </>
        )}
        <p className="mt-6">
          <Link
            href="/admin/login"
            className="text-sm font-semibold text-primary hover:underline"
          >
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
