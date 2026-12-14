import Link from "next/link";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/public/BrandMark";
import { getSettings } from "@/services/settings";

const exploreLinks = [
  { href: "/vendors", label: "Explore Vendors" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#faq", label: "FAQ" },
];

const vendorLinks = [
  { href: "/register", label: "Register as a vendor" },
  { href: "/about", label: "Why list with us" },
];

const houseLinks = [
  { href: "/about", label: "About us" },
  { href: "/support", label: "Support" },
  // { href: "/admin/login", label: "Admin sign in" },
];

function SocialIcon({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <span
      className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
      aria-label={label}
    >
      {children}
    </span>
  );
}

export async function PublicFooter() {
  const settings = await getSettings();
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto bg-primary text-primary-foreground">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <BrandMark siteName={settings.siteName} tone="onDark" />
          <div className="mt-6 flex items-center gap-3">
            <SocialIcon label="Facebook">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
                <path d="M14 9h3V6h-3c-1.7 0-3 1.3-3 3v2H9v3h2v7h3v-7h3l1-3h-4V9c0-.6.4-1 1-1Z" />
              </svg>
            </SocialIcon>
            <SocialIcon label="Instagram">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
                <path d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm10 2H7a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2Zm-5 3.5A3.5 3.5 0 1 1 8.5 12 3.5 3.5 0 0 1 12 8.5Zm0 2A1.5 1.5 0 1 0 13.5 12 1.5 1.5 0 0 0 12 10.5Zm4.75-3.25a.75.75 0 1 1-.75.75.75.75 0 0 1 .75-.75Z" />
              </svg>
            </SocialIcon>
            <SocialIcon label="X">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
                <path d="M17.6 3H20l-6.3 7.2L21 21h-5.4l-4.2-5.5L6.4 21H4l6.8-7.8L3 3h5.5l3.8 5.1L17.6 3Zm-1.9 16.2h1.5L8.4 4.7H6.8l8.9 14.5Z" />
              </svg>
            </SocialIcon>
          </div>
        </div>

        <FooterColumn title="Explore" links={exploreLinks} />
        <FooterColumn title="For Vendors" links={vendorLinks} />
        <FooterColumn title="Our House" links={houseLinks} />
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 text-xs text-primary-foreground/65 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} {settings.siteName}. All rights reserved.</p>
          <div className="flex gap-4">
            <Link href="/privacy" className="hover:text-white">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-white">
              Terms of Use
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) {
  return (
    <div>
      <p className="mb-4 text-sm font-semibold">{title}</p>
      <div className="flex flex-col gap-2.5 text-sm text-primary-foreground/80">
        {links.map((link) => (
          <Link key={`${title}-${link.label}`} href={link.href} className="hover:text-white">
            {link.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
