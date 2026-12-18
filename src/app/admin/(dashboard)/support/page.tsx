import { Suspense } from "react";
import { AdminSupportList } from "@/components/admin/AdminSupportList";
import { requirePermission } from "@/lib/auth";
import { listSupportTickets } from "@/services/support";
import type { SupportTicketStatus } from "@/generated/prisma/client";

type PageProps = {
  searchParams: Promise<{
    status?: string;
    search?: string;
    page?: string;
  }>;
};

const VALID_STATUSES = new Set<SupportTicketStatus>([
  "OPEN",
  "AWAITING_CUSTOMER",
  "AWAITING_SUPPORT",
  "CLOSED",
]);

export default async function AdminSupportPage({ searchParams }: PageProps) {
  await requirePermission("support.manage");
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  const rawStatus = params.status?.toUpperCase();
  const status =
    rawStatus && VALID_STATUSES.has(rawStatus as SupportTicketStatus)
      ? (rawStatus as SupportTicketStatus)
      : "ALL";

  const result = await listSupportTickets({
    status,
    search: params.search,
    page,
    pageSize: 20,
  });

  return (
    <main>
      <h1 className="font-display text-3xl font-semibold">Support</h1>
      <p className="mt-2 text-sm text-muted">
        Customers can keep replying by email until a ticket is closed.
      </p>

      <div className="mt-8">
        <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>
          <AdminSupportList
            tickets={result.items.map((ticket) => ({
              ...ticket,
              lastMessageAt: ticket.lastMessageAt.toISOString(),
              createdAt: ticket.createdAt.toISOString(),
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
