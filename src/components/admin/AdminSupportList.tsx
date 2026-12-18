/**
 * Admin support ticket inbox table with status filters.
 */
"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatDisplayDate } from "@/utils/format";
import { supportTicketStatusLabel } from "@/utils/support";
import type { SupportTicketStatus } from "@/generated/prisma/client";

export type AdminSupportListItem = {
  id: string;
  subject: string;
  requesterName: string;
  requesterEmail: string;
  status: SupportTicketStatus;
  lastMessageAt: Date | string;
  createdAt: Date | string;
  assignedTo: { id: string; name: string } | null;
  _count: { messages: number };
};

const STATUS_FILTERS: { value: string; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "OPEN", label: "Open" },
  { value: "AWAITING_SUPPORT", label: "Needs reply" },
  { value: "AWAITING_CUSTOMER", label: "Awaiting customer" },
  { value: "CLOSED", label: "Closed" },
];

export function AdminSupportList({
  tickets,
  total,
  page,
  totalPages,
}: {
  tickets: AdminSupportListItem[];
  total: number;
  page: number;
  totalPages: number;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const status = searchParams.get("status") ?? "ALL";
  const search = searchParams.get("search") ?? "";

  function setFilter(next: { status?: string; search?: string; page?: number }) {
    const params = new URLSearchParams(searchParams.toString());
    if (next.status !== undefined) {
      if (next.status === "ALL") params.delete("status");
      else params.set("status", next.status);
    }
    if (next.search !== undefined) {
      if (!next.search.trim()) params.delete("search");
      else params.set("search", next.search.trim());
    }
    if (next.page !== undefined) {
      if (next.page <= 1) params.delete("page");
      else params.set("page", String(next.page));
    } else {
      params.delete("page");
    }
    const qs = params.toString();
    router.push(qs ? `/admin/support?${qs}` : "/admin/support");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((filter) => {
            const active = status === filter.value;
            return (
              <button
                key={filter.value}
                type="button"
                onClick={() => setFilter({ status: filter.value })}
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "bg-[#f5f2ea] text-foreground/80 hover:bg-[#efebe0]"
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>

        <form
          className="flex w-full max-w-sm gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            setFilter({ search: String(form.get("search") ?? "") });
          }}
        >
          <input
            name="search"
            defaultValue={search}
            placeholder="Search tickets…"
            className="h-10 flex-1 rounded-full border border-border bg-white px-4 text-sm outline-none ring-primary/30 focus:ring-2"
          />
          <button
            type="submit"
            className="h-10 shrink-0 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"
          >
            Search
          </button>
        </form>
      </div>

      <p className="text-sm text-muted">{total} ticket{total === 1 ? "" : "s"}</p>

      {tickets.length === 0 ? (
        <EmptyState
          title="No support tickets"
          description="When customers submit a request, it will show up here."
          variant="generic"
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border/80 bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-border/70 bg-[#faf8f2] text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Subject</th>
                <th className="px-4 py-3 font-medium">Requester</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Messages</th>
                <th className="px-4 py-3 font-medium">Updated</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((ticket) => (
                <tr
                  key={ticket.id}
                  className="border-b border-border/50 last:border-0 hover:bg-[#faf8f2]/60"
                >
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/support/${ticket.id}`}
                      className="font-medium text-foreground hover:text-primary"
                    >
                      {ticket.subject}
                    </Link>
                    {ticket.assignedTo ? (
                      <p className="mt-0.5 text-xs text-muted">
                        Assigned to {ticket.assignedTo.name}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{ticket.requesterName}</p>
                    <p className="text-xs text-muted">{ticket.requesterEmail}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      status={ticket.status}
                      label={supportTicketStatusLabel(ticket.status)}
                    />
                  </td>
                  <td className="px-4 py-3 text-muted">{ticket._count.messages}</td>
                  <td className="px-4 py-3 text-muted">
                    {formatDisplayDate(ticket.lastMessageAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 ? (
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setFilter({ page: page - 1 })}
            className="rounded-full border border-border px-4 py-2 text-sm disabled:opacity-40"
          >
            Previous
          </button>
          <p className="text-sm text-muted">
            Page {page} of {totalPages}
          </p>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setFilter({ page: page + 1 })}
            className="rounded-full border border-border px-4 py-2 text-sm disabled:opacity-40"
          >
            Next
          </button>
        </div>
      ) : null}
    </div>
  );
}
