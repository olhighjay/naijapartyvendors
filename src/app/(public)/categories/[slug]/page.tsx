import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { VendorCard } from "@/components/vendors/VendorCard";
import { getCategoryBySlug } from "@/services/categories";
import { searchPublicVendors } from "@/services/vendors";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; state?: string; city?: string; page?: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug, { activeOnly: true });
  if (!category) {
    return { title: "Category not found", robots: { index: false, follow: false } };
  }
  const description =
    category.description.trim() ||
    `Browse approved ${category.name} vendors for parties and events in Nigeria.`;
  return {
    title: category.name,
    description,
    alternates: { canonical: `/categories/${encodeURIComponent(category.slug)}` },
  };
}

async function CategoryContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; state?: string; city?: string; page?: string }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const category = await getCategoryBySlug(slug);
  if (!category || !category.isActive) notFound();

  const result = await searchPublicVendors({
    categorySlug: category.slug,
    keyword: query.q,
    state: query.state,
    city: query.city,
    page: Number(query.page ?? "1") || 1,
  });

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <p className="text-sm text-muted">
        <Link href="/vendors" className="hover:underline">
          Vendors
        </Link>{" "}
        / {category.name}
      </p>
      <h1 className="mt-2 font-display text-4xl font-semibold">{category.name}</h1>
      {category.description ? (
        <p className="mt-2 max-w-2xl text-muted">{category.description}</p>
      ) : null}

      {result.items.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            variant="vendors"
            title="No vendors in this category yet"
            description="Approved listings for this category will show up here. Browse other categories or check back soon."
            action={
              <Link href="/vendors" className="text-sm font-semibold text-primary underline">
                Browse all vendors
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {result.items.map((vendor) => (
            <VendorCard key={vendor.id} vendor={vendor} />
          ))}
        </div>
      )}

    </main>
  );
}

export default function CategoryPage({ params, searchParams }: PageProps) {
  return (
    <Suspense fallback={<main className="p-10 text-muted">Loading…</main>}>
      <CategoryContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
