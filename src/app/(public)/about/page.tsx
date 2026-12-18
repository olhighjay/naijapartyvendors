import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/services/settings";

export const metadata: Metadata = {
  title: "About",
  description:
    "Naija Party Vendors is a public directory of event and party businesses across Nigeria.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const settings = await getSettings();

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-3xl font-semibold sm:text-4xl">About</h1>
      <div className="mt-6 whitespace-pre-wrap text-lg leading-relaxed text-foreground/90">
        {settings.aboutText}
      </div>
      <div className="mt-10 space-y-3 text-foreground/85">
        <p>
          Visitors browse approved vendors and continue on WhatsApp. There is no
          visitor account.
        </p>
        <p>
          Vendors submit a registration form. Listings stay private until an
          administrator approves them. Vendors do not get a login.
        </p>
      </div>
      <div className="mt-10 flex flex-wrap gap-4">
        <Link href="/vendors" className="text-primary underline">
          Browse vendors
        </Link>
        <Link href="/register" className="text-primary underline">
          List your business
        </Link>
      </div>
    </main>
  );
}
