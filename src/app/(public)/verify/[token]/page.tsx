import Link from "next/link";
import { VerifyResendForm } from "@/components/verify/VerifyResendForm";
import { logAudit } from "@/services/audit";
import { channelLabel } from "@/utils/verification";
import { AuditActions } from "@/utils/audit-actions";
import { consumeVerificationToken } from "@/services/verification";

type PageProps = { params: Promise<{ token: string }> };

export default async function VerifyPage({ params }: PageProps) {
  const { token: raw } = await params;
  const token = decodeURIComponent(raw);
  const outcome = await consumeVerificationToken(token);

  if (outcome.status === "verified") {
    await logAudit({
      action: AuditActions.VENDOR_VERIFY,
      actorType: "PUBLIC",
      actorLabel: outcome.businessName,
      entityType: "Vendor",
      whatChanged: `${outcome.channel === "EMAIL" ? "Email" : "WhatsApp"} verification`,
      from: "UNVERIFIED",
      to: "VERIFIED",
      metadata: {
        channel: outcome.channel,
        bothVerified: outcome.bothVerified,
        businessName: outcome.businessName,
      },
    });
  }

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-lg flex-col justify-center px-5 py-16">
      {outcome.status === "invalid" ? (
        <>
          <h1 className="font-display text-3xl font-semibold text-foreground">
            Link not found
          </h1>
          <p className="mt-3 text-muted">
            This verification link is invalid or has already been replaced.
            Check your email or WhatsApp for the latest message, or contact
            support if you need help.
          </p>
        </>
      ) : null}

      {outcome.status === "expired" ? (
        <>
          <h1 className="font-display text-3xl font-semibold text-foreground">
            Link expired
          </h1>
          <p className="mt-3 text-muted">
            The {channelLabel(outcome.channel)} verification link for{" "}
            <span className="font-medium text-foreground">
              {outcome.businessName}
            </span>{" "}
            is no longer valid.
          </p>
          <VerifyResendForm
            token={outcome.token}
            channelLabelText={channelLabel(outcome.channel)}
          />
        </>
      ) : null}

      {outcome.status === "verified" || outcome.status === "already_verified" ? (
        <>
          <h1 className="font-display text-3xl font-semibold text-foreground">
            {outcome.status === "verified"
              ? `${channelLabel(outcome.channel) === "email" ? "Email" : "WhatsApp"} verified`
              : `${channelLabel(outcome.channel) === "email" ? "Email" : "WhatsApp"} already verified`}
          </h1>
          <p className="mt-3 text-muted">
            {outcome.status === "verified" ? (
              <>
                Your {channelLabel(outcome.channel)} for{" "}
                <span className="font-medium text-foreground">
                  {outcome.businessName}
                </span>{" "}
                has now been verified.
              </>
            ) : (
              <>
                Your {channelLabel(outcome.channel)} for{" "}
                <span className="font-medium text-foreground">
                  {outcome.businessName}
                </span>{" "}
                was already verified.
              </>
            )}
          </p>
          {outcome.bothVerified ? (
            <div className="mt-6 rounded-2xl bg-surface p-5 ring-1 ring-border">
              <p className="font-medium text-foreground">
                Your business is now under review
              </p>
              <p className="mt-2 text-sm text-muted">
                You will receive a confirmation email within the next 3 working
                days.
              </p>
            </div>
          ) : outcome.channel === "EMAIL" ? (
            <div className="mt-4 space-y-2 text-sm text-muted">
              {outcome.whatsappLinkSent ? (
                <p>
                  A WhatsApp verification link has been sent. Open WhatsApp and
                  tap the link within 24 hours.
                </p>
              ) : (
                <p>
                  We could not send the WhatsApp verification link
                  {outcome.whatsappLinkError
                    ? `: ${outcome.whatsappLinkError}`
                    : ". Contact support if you need help."}
                </p>
              )}
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted">
              Please also open the verification link sent to your email.
            </p>
          )}
        </>
      ) : null}

      <Link
        href="/"
        className="mt-10 inline-flex h-11 w-fit items-center justify-center rounded-full border border-border px-5 text-sm font-semibold text-foreground transition hover:bg-admin-bg"
      >
        Back to home
      </Link>
    </main>
  );
}
