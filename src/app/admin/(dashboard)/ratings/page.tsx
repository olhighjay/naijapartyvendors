import { Suspense } from "react";
import { AdminRatingsList } from "@/components/admin/AdminRatingsList";
import { requirePermission } from "@/lib/auth";
import { hasPermission } from "@/utils/admin-permissions";
import { parsePageSize } from "@/utils/pagination";
import { listRatingsAdmin } from "@/services/ratings";

type PageProps = {
  searchParams: Promise<{
    page?: string;
    pageSize?: string;
  }>;
};

export default async function AdminRatingsPage({ searchParams }: PageProps) {
  const admin = await requirePermission("ratings.read");
  const readOnly = !hasPermission(admin.role, "ratings.write");
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  const pageSize = parsePageSize(params.pageSize);

  const result = await listRatingsAdmin({ page, pageSize });

  return (
    <main>
      <h1 className="font-display text-3xl font-semibold">Ratings</h1>
      {readOnly ? (
        <p className="mt-2 text-sm text-muted">
          You can view ratings. Moderation actions require an Admin.
        </p>
      ) : null}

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
            readOnly={readOnly}
          />
        </Suspense>
      </div>
    </main>
  );
}
