import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/services/settings";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "How Naija Party Vendors uses cookies and handles personal information.",
  alternates: { canonical: "/privacy" },
};

export default async function PrivacyPage() {
  const settings = await getSettings();

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-3xl font-semibold sm:text-4xl">Privacy policy</h1>
      <p className="mt-3 text-sm text-muted">Last updated: 3 December 2026</p>

      <div className="mt-8 space-y-6 text-[15px] leading-7 text-foreground/90">
        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-foreground">Who we are</h2>
          <p>
            {settings.siteName} is a public directory of event and party vendors in Nigeria.
            Visitors can browse listings and contact vendors on WhatsApp. Vendors can submit a
            listing for review before it appears publicly.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-foreground">Essential cookies</h2>
          <p>
            We use essential cookies to keep the site secure and working properly. These are
            required for the service and are not used for advertising.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-foreground">Optional cookies</h2>
          <p>
            With your consent, we may use optional cookies (including third-party measurement
            tools) to understand how visitors use the directory — for example which pages are
            viewed — so we can improve the experience. These cookies are only set after you choose{" "}
            <strong>Accept cookies</strong> on the cookie settings banner. You can choose{" "}
            <strong>Reject optional cookies</strong> and continue using the directory.
          </p>
          <p>
            When optional cookies are enabled, third-party providers may process data according to
            their own policies. We configure privacy-friendly options such as IP anonymization
            where available.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-foreground">
            Information you submit
          </h2>
          <p>
            Vendor registrations, support messages, and reviews include details you choose to send
            (such as business name, contact details, and review text). We use that information to
            operate the directory and respond to you.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-foreground">Contact</h2>
          <p>
            Questions about privacy or cookies? Reach us through{" "}
            <Link href="/support" className="text-primary underline">
              Support
            </Link>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
