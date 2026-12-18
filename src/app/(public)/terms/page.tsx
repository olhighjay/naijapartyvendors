import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/services/settings";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "Terms for using Naija Party Vendors as a visitor or vendor.",
  alternates: { canonical: "/terms" },
};

export default async function TermsPage() {
  const settings = await getSettings();

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-3xl font-semibold sm:text-4xl">Terms of use</h1>
      <p className="mt-3 text-sm text-muted">Last updated: 3 December 2026</p>

      <div className="mt-8 space-y-6 text-[15px] leading-7 text-foreground/90">
        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-foreground">Agreement</h2>
          <p>
            By using {settings.siteName}, you agree to these Terms of Use. If you do not agree,
            please do not use the site. Our{" "}
            <Link href="/privacy" className="text-primary underline">
              Privacy policy
            </Link>{" "}
            explains how we handle cookies and personal information.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-foreground">What the platform is</h2>
          <p>
            {settings.siteName} is a public directory of event and party vendors in Nigeria. We help
            visitors discover listings and continue conversations on WhatsApp. We are not a party to
            bookings, payments, or contracts between visitors and vendors.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-foreground">Visitors</h2>
          <p>
            You may browse approved listings and contact vendors using the tools we provide. You
            agree not to misuse the directory — including scraping at scale, spam, harassment, or
            attempts to disrupt the service.
          </p>
          <p>
            Reviews must be honest and based on your own experience. Do not post unlawful, abusive,
            misleading, or infringing content.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-foreground">Vendor registration</h2>
          <p>
            When you submit a vendor listing, you confirm that you are authorised to represent the
            business, that the information you provide is accurate, and that you have the rights to
            any photos, videos, logos, and text you upload.
          </p>
          <p>
            Listings stay private until an administrator reviews and approves them. We may edit,
            refuse, suspend, or remove a listing that is incomplete, misleading, unlawful, or
            inconsistent with these terms. Vendors do not receive a public login account on this
            platform.
          </p>
          <p>
            By registering, you grant {settings.siteName} a non-exclusive licence to host, display,
            and promote your listing content (including business name, description, media, and
            contact pathways such as WhatsApp) for operating the directory.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-foreground">No guarantees</h2>
          <p>
            We aim to keep the directory useful and available, but we do not guarantee uninterrupted
            access, perfect accuracy of vendor information, or any particular outcome from contacting
            a vendor. Arrangements you make with vendors are solely between you and them.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-foreground">Liability</h2>
          <p>
            To the fullest extent permitted by law, {settings.siteName} is not liable for disputes,
            losses, or damages arising from vendor–customer dealings, reliance on listing content, or
            temporary unavailability of the site. Nothing in these terms excludes liability that
            cannot be excluded under applicable Nigerian law.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-foreground">Changes</h2>
          <p>
            We may update these terms from time to time. The “Last updated” date at the top will
            change when we do. Continued use of the site after updates means you accept the revised
            terms.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-foreground">Contact</h2>
          <p>
            Questions about these terms? Reach us through{" "}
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
