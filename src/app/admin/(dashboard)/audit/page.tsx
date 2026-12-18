import { Suspense } from "react";
import { AdminAuditList } from "@/components/admin/AdminAuditList";
import { requirePermission } from "@/lib/auth";
import { listAuditLogs } from "@/services/audit";
import type { AuditActorType } from "@/generated/prisma/client";

type PageProps = {
  searchParams: Promise<{
    actorType?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: string;
  }>;
};

const VALID_ACTORS = new Set<AuditActorType>([
  "ADMIN",
  "PUBLIC",
  "REVIEWER",
  "SYSTEM",
]);

export default async function AdminAuditPage({ searchParams }: PageProps) {
  await requirePermission("audit.view");
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  const rawActor = params.actorType?.toUpperCase();
  const actorType =
    rawActor && VALID_ACTORS.has(rawActor as AuditActorType)
      ? (rawActor as AuditActorType)
      : "ALL";

  const result = await listAuditLogs({
    actorType,
    dateFrom: params.dateFrom,
    dateTo: params.dateTo,
    page,
    pageSize: 40,
  });

  return (
    <main>
      <h1 className="font-display text-3xl font-semibold">Audit trail</h1>
      <p className="mt-2 text-sm text-muted">
        Append-only log of admin and public mutations across the app.
      </p>

      <div className="mt-8">
        <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>
          <AdminAuditList
            items={result.items.map((item) => ({
              id: item.id,
              action: item.action,
              whatChanged: item.whatChanged,
              from: item.from,
              to: item.to,
              actorType: item.actorType,
              actorLabel: item.actorLabel,
              entityType: item.entityType,
              entityId: item.entityId,
              metadata: item.metadata,
              ip: item.ip,
              userAgent: item.userAgent,
              createdAt: item.createdAt.toISOString(),
              actorAdmin: item.actorAdmin,
            }))}
            total={result.total}
            page={result.page}
            totalPages={result.totalPages}
          />
        </Suspense>
      </div>
    </main>
  );
}
