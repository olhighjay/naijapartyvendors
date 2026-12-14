import { Suspense } from "react";
import { AdminRatingsList } from "@/components/admin/AdminRatingsList";
import { requireAdmin } from "@/lib/auth";
import { parsePageSize } from "@/utils/pagination";
import { listRatingsAdmin } from "@/services/ratings";

type PageProps = {
  searchParams: Promise<{
    page?: string;
    pageSize?: string;
  }>;
};

export default async function AdminRatingsPage({ searchParams }: PageProps) {
  await requireAdmin();
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  const pageSize = parsePageSize(params.pageSize);

  const result = await listRatingsAdmin({ page, pageSize });

  return (
    <main>
      <h1 className="font-display text-3xl font-semibold">Ratings</h1>

      <div className="mt-8">
        <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>
          <AdminRatingsList
            ratings={result.items.map((rating) => ({
              ...rating,
              createdAt: rating.createdAt.toISOString(),
            }))}
            page={result.page}
            pageSize={result.pageSize}
            total={result.total}
          />
        </Suspense>
      </div>
    </main>
  );
}
