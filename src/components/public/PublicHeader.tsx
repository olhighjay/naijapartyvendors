import Link from "next/link";
import { BrandMark } from "@/components/public/BrandMark";
import { PublicMobileMenu } from "@/components/public/PublicMobileMenu";
import { getSettings } from "@/services/settings";

const links = [
  { href: "/vendors", label: "Explore Vendors" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#faq", label: "FAQ" },
];

export async function PublicHeader() {
  const settings = await getSettings();

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-[#FFF8ED]/90 backdrop-blur-md">
      <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:gap-4 sm:py-4">
        <BrandMark
          siteName={settings.siteName}
          markOnly
          logoClassName="h-14 w-14 sm:h-14 sm:w-20"
          className="h-14 w-20"
        />

        <nav className="hidden items-center gap-8 text-sm font-medium text-foreground/80 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="transition hover:text-primary"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/register"
            className="hidden rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90 sm:inline-flex"
          >
            Register as a vendor
          </Link>
          <PublicMobileMenu links={links} />
        </div>
      </div>
    </header>
  );
}
