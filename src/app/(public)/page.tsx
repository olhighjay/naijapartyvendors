import type { Metadata } from "next";
import Link from "next/link";
import { LandingFaq } from "@/components/landing/LandingFaq";
import { LandingHeroSearch } from "@/components/landing/LandingHeroSearch";
import { LandingVendorCard } from "@/components/landing/LandingVendorCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { getSettings } from "@/services/settings";
import { listActiveCategories } from "@/services/categories";
import { listRecentlyApproved, searchPublicVendors } from "@/services/vendors";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  return {
    title: settings.siteName,
    description: settings.heroSupportingSentence,
    alternates: { canonical: "/" },
    openGraph: {
      title: settings.siteName,
      description: settings.heroSupportingSentence,
      url: "/",
    },
  };
}

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Discover",
    body: "Search vendors by service and location. Explore their photos, packages and business information.",
    circleClass: "bg-[#D8EFFF] text-[#1a2b4a]",
  },
  {
    step: "02",
    title: "Compare",
    body: "Shortlist vendors that fit your event, style and budget. Ask questions directly before you decide.",
    circleClass: "bg-[#FFD9E8] text-[#3d2a3a]",
  },
  {
    step: "03",
    title: "Connect",
    body: "Send an enquiry through WhatsApp and agree availability, pricing and booking details with the vendor.",
    circleClass: "bg-[#DFF9E1] text-[#1c3d34]",
  },
] as const;

function CtaArrowIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      className="h-[22px] w-[22px] shrink-0"
    >
      <path
        d="M8 12H16M13 15L16 12L13 9"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 22C7.28595 22 4.92893 22 3.46447 20.5355C2 19.0711 2 16.714 2 12C2 7.28595 2 4.92893 3.46447 3.46447C4.92893 2 7.28595 2 12 2C16.714 2 19.0711 2 20.5355 3.46447C22 4.92893 22 7.28595 22 12C22 16.714 22 19.0711 20.5355 20.5355C19.0711 22 16.714 22 12 22Z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}

const CATEGORY_BLURBS: Record<string, string> = {
  catering: "Everything food & drinks",
  caterers: "Everything food & drinks",
  "photography-and-videography": "Capture your moments",
  photographers: "Capture your moments",
  photography: "Capture your moments",
  "event-decoration": "Style and ambiance experts",
  decorators: "Style and ambiance experts",
  decoration: "Style and ambiance experts",
  "rentals-chairs-tables-canopies-cooling": "Music, shows, and fun activities",
  "event-rentals": "Music, shows, and fun activities",
  rentals: "Music, shows, and fun activities",
  "dj-and-music": "Music, shows, and fun activities",
};

function categoryBlurb(category: { slug: string; name: string; description: string }) {
  const fromMap = CATEGORY_BLURBS[category.slug.toLowerCase()];
  if (fromMap) return fromMap;
  const byName = Object.entries(CATEGORY_BLURBS).find(([key]) =>
    category.name.toLowerCase().includes(key.replace(/-/g, " ")),
  );
  if (byName) return byName[1];
  const desc = category.description.trim();
  if (desc) return desc.length > 48 ? `${desc.slice(0, 45)}…` : desc;
  return "Explore this service";
}

const FAQ_ITEMS = [
  {
    question: "What is Naija Party Vendors?",
    answer:
      "Naija Party Vendors is a public directory of businesses that serve events and parties across Nigeria. Browse approved listings, compare photos and ratings, then enquire on WhatsApp.",
  },
  {
    question: "How do I find a vendor?",
    answer:
      "Use search and filters for category, state, or LGA. You can also browse categories from the home page and open any approved profile for photos, pricing notes, and ratings.",
  },
  {
    question: "How do I contact a vendor?",
    answer:
      "On a vendor profile, use the WhatsApp button. It opens a prepared message so you can enquire without creating an account.",
  },
  {
    question: "How do I become a vendor?",
    answer:
      "Submit your business through the registration form. An administrator reviews the listing before it goes live. Vendors do not get a login — the team publishes and maintains public profiles.",
  },
  {
    question: "Is there a cost to list my business?",
    answer:
      "Listing is free to submit for review. Publish timing and any future programmes are managed by the Naija Party Vendors team.",
  },
] as const;

function highlightHeroTitle(title: string) {
  const words = title.split(" ");
  return words.map((word, index) => {
    const bare = word.replace(/[^a-zA-Z]/g, "");
    const highlight = ["vendors", "Vendors"].includes(bare);
    return (
      <span
        key={`${word}-${index}`}
        className={highlight ? "text-accent" : undefined}
      >
        {word}
        {index < words.length - 1 ? " " : ""}
      </span>
    );
  });
}

export default async function HomePage() {
  const [settings, categories, recent, vendorCount] = await Promise.all([
    getSettings(),
    listActiveCategories(),
    listRecentlyApproved(6),
    searchPublicVendors({ page: 1, pageSize: 1 }),
  ]);

  const featuredCategories = categories.slice(0, 4);
  const remainingVendors = Math.max(0, vendorCount.total - recent.length);

  return (
    <div className="overflow-x-hidden bg-[#F9FBF9]">
      {/* Hero */}
      <section className="relative bg-[#FFF8ED] pb-10 sm:pb-12">
        <div className="mx-auto max-w-6xl px-4 pb-8 pt-12 text-center sm:pt-16">
          <h1 className="landing-fade-up mx-auto max-w-4xl font-display text-[2rem] font-semibold leading-[1.12] tracking-tight text-primary sm:text-5xl lg:text-[70px]">
            {highlightHeroTitle(
              settings.heroTitle ||
              "Find the right Vendors for your next Celebration",
            )}
          </h1>
          <p className="landing-fade-up-delay mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
            {settings.heroSupportingSentence ||
              "Making your events easy by connecting you with the right vendors, all in one place."}
          </p>
          <div className="landing-fade-up-delay-2 mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/vendors"
              className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-primary pl-6 pr-3.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90"
            >
              Find your party vendors
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/arrow.svg"
                alt=""
                width={22}
                height={22}
                className="h-[22px] w-[22px]"
              />
            </Link>
            <Link
              href="/register"
              className="inline-flex min-h-12 items-center justify-center rounded-full border border-foreground bg-transparent px-6 text-sm font-semibold text-foreground transition hover:bg-foreground/5"
            >
              I&apos;m a Vendor
            </Link>
          </div>
        </div>

        <div className="landing-hero-image relative mx-auto mt-6 max-w-6xl px-4">
          <div className="overflow-hidden rounded-[1.5rem] sm:rounded-[2rem]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/banquette_banner.png"
              alt="Elegant banquet hall ready for a celebration"
              className="h-[280px] w-full object-cover object-center sm:h-[360px] lg:h-[420px]"
            />
          </div>
        </div>

        <div className="relative z-10 mx-auto -mt-8 max-w-6xl px-4 sm:-mt-10">
          <LandingHeroSearch
            showKeyword={false}
            categories={categories.map((c) => ({
              id: c.id,
              slug: c.slug,
              name: c.name,
            }))}
          />
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-24 py-16 sm:py-25">
        <div className="mx-auto grid max-w-6xl gap-5 px-4 lg:grid-cols-[1fr_1.05fr] lg:items-stretch lg:gap-6">
          <div className="flex flex-col justify-between rounded-[40px] bg-[#f7f4eb] p-8 sm:p-10 lg:p-12">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-primary bg-white px-3.5 py-1.5 text-xs font-semibold text-primary">
                <span className="h-2 w-2 rounded-full bg-primary" aria-hidden />
                Simple from start to finish
              </span>
              <h2 className="mt-6 font-display text-4xl font-medium tracking-tight text-primary sm:text-5xl">
                How It Works
              </h2>
              <p className="mt-4 max-w-md text-base leading-relaxed text-[#3f4654]">
                From first search to WhatsApp enquiry, Naija Party Vendors makes
                finding the right people for your celebration simple, clear, and
                stress-free.
              </p>
            </div>
            <Link
              href="/vendors"
              className="mt-10 inline-flex w-fit min-h-12 items-center justify-center gap-2.5 rounded-full bg-primary pl-6 pr-3.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
            >
              Explore
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/arrow.svg"
                alt=""
                width={22}
                height={22}
                className="h-[22px] w-[22px]"
              />
            </Link>
          </div>

          <div className="flex flex-col gap-4">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="flex flex-1 items-start gap-4 rounded-[24px] bg-white p-5 sm:p-6"
              >
                <div
                  className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-sm font-bold tabular-nums ${item.circleClass}`}
                >
                  {item.step}
                </div>
                <div className="min-w-0 pt-0.5">
                  <h3 className="text-lg font-bold text-[#1a1f2e]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#6b7280]">
                    {item.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="bg-white py-12 sm:py-20">
        <div className="mx-auto max-w-6xl px-4">
          <div className="mb-10 flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-[#F3FBF6] px-3.5 py-1.5 text-xs font-semibold text-primary">
                <span className="h-2 w-2 rounded-full bg-primary" aria-hidden />
                Explore services
              </span>
              <h2 className="mt-5 font-display text-3xl font-medium tracking-tight text-primary sm:text-[40px]">
                Everything your event needs
              </h2>
              <p className="mt-3 text-base text-[#5b6475]">
                Discover vendors for the moments that matter.
              </p>
            </div>
            <Link
              href="/vendors"
              className="shrink-0 pt-1 text-sm font-semibold text-primary hover:underline sm:pt-14"
            >
              Browse all vendors
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <Link
              href="/vendors"
              className="flex flex-col rounded-[1.25rem] bg-[#FFF8ED] p-5 transition hover:-translate-y-0.5"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/ChefHat.png"
                alt=""
                width={48}
                height={48}
                className="h-12 w-12 object-contain"
              />
              <h3 className="mt-5 text-lg font-semibold text-[#1a1f2e]">
                All Vendors
              </h3>
              <p className="mt-1.5 text-sm text-[#6b7280]">Explore everything</p>
            </Link>

            {featuredCategories.map((category) => (
              <Link
                key={category.id}
                href={`/categories/${category.slug}`}
                className="flex flex-col rounded-[1.25rem] bg-[#F3F6F9] p-5 transition hover:-translate-y-0.5 hover:bg-[#eef2f6]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/icons/Vector.png"
                  alt=""
                  width={48}
                  height={48}
                  className="h-12 w-12 object-contain"
                />
                <h3 className="mt-5 text-lg font-semibold text-[#1a1f2e]">
                  {category.name}
                </h3>
                <p className="mt-1.5 text-sm text-[#6b7280]">
                  {categoryBlurb(category)}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Vendors showcase */}
      <section className="py-20 sm:py-24 bg-[#FCF8F1]">
        <div className="mx-auto max-w-6xl px-4">
          <div className="mb-10 max-w-xl text-left">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary bg-white px-3.5 py-1.5 text-xs font-semibold text-primary">
              <span className="h-2 w-2 rounded-full bg-primary" aria-hidden />
              Vendor Spotlight
            </span>
            <h2 className="mt-6 font-display font-medium tracking-tight text-foreground sm:text-[40px] text-3xl">
              Meet the vendors making every event special
            </h2>
            <p className="mt-3 text-muted">
              Explore some of the amazing vendors on our platform. From event decorators to caterers and photographers, find the right professionals for your next celebration.
            </p>
          </div>

          {recent.length === 0 ? (
            <EmptyState
              variant="vendors"
              title="No approved vendors yet"
              description="Fresh listings will show up here once they’re approved. Know a great vendor? Invite them to join."
              action={
                <Link
                  href="/register"
                  className="text-sm font-semibold text-primary underline"
                >
                  Register as a vendor
                </Link>
              }
            />
          ) : (
            <>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {recent.map((vendor) => (
                  <LandingVendorCard key={vendor.id} vendor={vendor} />
                ))}
              </div>
              <div className="mt-10 flex justify-center">
                <Link
                  href="/vendors"
                  className="mt-10 inline-flex w-fit min-h-12 items-center justify-center gap-2.5 rounded-full bg-primary pl-6 pr-3.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
                >
                  Explore More Vendors
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/icons/arrow.svg"
                    alt=""
                    width={22}
                    height={22}
                    className="h-[22px] w-[22px]"
                  />
                </Link>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Become a vendor */}
      <section className="py-16 sm:py-[100px]">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 lg:grid-cols-2 lg:gap-14">
          <div className="overflow-hidden rounded-[1.75rem]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/become_a_vendor.png"
              alt="Evening event marquee lit for a celebration"
              className="aspect-square w-full object-cover"
            />
          </div>
          <div>
            <h2 className="font-display font-medium tracking-tight text-foreground text-3xl sm:text-4xl lg:text-6xl">
              Your next customer could be looking for you
            </h2>
            <p className="mt-4 max-w-md text-base leading-relaxed text-muted">
              Showcase your work, list your services and connect with potential customers looking for event vendors. It's a simple way to give your business more visibility and attract new opportunities.
            </p>
            <Link
              href="/register"
              className="mt-8 inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
            >
              List your business
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-24 py-20 sm:py-24 bg-[#FCF8F1]">
        <div className="mx-auto max-w-6xl px-4">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary bg-white px-3.5 py-1.5 text-xs font-semibold text-primary">
            <span className="h-2 w-2 rounded-full bg-primary" aria-hidden />
            FAQs
          </span>
          <div className="mt-6 gap-10 grid lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
            <div>
              <h2 className="font-display text-4xl font-medium tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                Got questions? We&apos;ve got answers.
              </h2>
              <p className="mt-3 text-muted">
                Everything you need to know about discovering vendors
                and listing your business on our platform.
              </p>
            </div>
            <LandingFaq items={[...FAQ_ITEMS]} />
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="pb-20 py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex flex-col gap-8 rounded-[1.75rem] bg-primary px-6 py-12 text-primary-foreground sm:px-10 sm:py-14 lg:flex-row lg:items-center lg:justify-between lg:gap-12 lg:px-14 lg:py-16">
            <div className="min-w-0 max-w-2xl lg:flex-1">
              <h2 className="font-display text-3xl font-medium leading-[1.12] tracking-tight sm:text-4xl lg:text-[3.25rem]">
                Your next event deserves the right people
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-primary-foreground/80 sm:text-base">
                From finding the perfect vendors to showcasing your business, we
                are here to make every connection count.
              </p>
            </div>
            <div className="flex w-full shrink-0 flex-col gap-3 sm:max-w-xs lg:w-[17.5rem]">
              <Link
                href="/register"
                className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-white pl-6 pr-3.5 text-sm font-semibold text-primary transition hover:bg-white/90"
              >
                List your business
                <CtaArrowIcon />
              </Link>
              <Link
                href="/vendors"
                className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full border border-white/70 pl-6 pr-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Explore vendors
                <CtaArrowIcon />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
