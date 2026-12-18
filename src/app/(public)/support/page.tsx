import type { Metadata } from "next";
import { SupportContactForm } from "@/components/support/SupportContactForm";

export const metadata: Metadata = {
  title: "Support",
  description: "Contact Naija Party Vendors support. We reply by email.",
  alternates: { canonical: "/support" },
};

export default function SupportPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:py-16">
      <h1 className="font-display text-3xl font-semibold sm:text-4xl">Support</h1>
      <p className="mt-3 text-base leading-relaxed text-foreground/85">
        Tell us what you need help with. We will email you, and you can keep
        replying from that thread until we close the ticket.
      </p>

      <div className="mt-10">
        <SupportContactForm />
      </div>
    </main>
  );
}
