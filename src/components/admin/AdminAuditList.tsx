/**
 * Filterable admin audit trail table with row detail modal.
 */
"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuditDetailDialog } from "@/components/admin/AuditDetailDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatDisplayDate } from "@/utils/format";

export type AdminAuditListItem = {
  id: string;
  action: string;
  whatChanged: string;
  from: string | null;
  to: string | null;
  actorType: string;
  actorLabel: string | null;
  entityType: string | null;
  entityId: string | null;
  metadata: unknown;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
  actorAdmin: { id: string; name: string; email: string; role: string } | null;
};

const ACTOR_FILTERS: { value: string; label: string }[] = [
  { value: "ALL", label: "All actors" },
  { value: "ADMIN", label: "Admins" },
  { value: "PUBLIC", label: "Public" },
  { value: "REVIEWER", label: "Reviewers" },
  { value: "SYSTEM", label: "System" },
];

const actorStyles: Record<string, string> = {
  ADMIN: "bg-[#D8EFFF] text-[#1C5B4E]",
  PUBLIC: "bg-[#FDE9CE80] text-[#F79009]",
  REVIEWER: "bg-[#E8E4F8] text-[#5B4B8A]",
  SYSTEM: "bg-zinc-200 text-zinc-700",
};

function formatDateTime(value: string) {
  const date = new Date(value);
  return `${formatDisplayDate(date)} · ${date.toLocaleTimeString("en-NG", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Lagos",
  })}`;
}

function ValueCell({ value }: { value: string | null }) {
  if (!value) {
    return <span className="text-muted">—</span>;
  }
  return (
    <span className="break-words text-foreground" title={value}>
      {value}
    </span>
  );
}

export function AdminAuditList({
  items,
  total,
  page,
  totalPages,
}: {
  items: AdminAuditListItem[];
  total: number;
  page: number;
  totalPages: number;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const actorType = searchParams.get("actorType") ?? "ALL";
  const dateFrom = searchParams.get("dateFrom") ?? "";
  const dateTo = searchParams.get("dateTo") ?? "";
  const [selected, setSelected] = useState<AdminAuditListItem | null>(null);

  function setFilter(next: {
    actorType?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: number;
  }) {
    const params = new URLSearchParams(searchParams.toString());
    if (next.actorType !== undefined) {
      if (next.actorType === "ALL") params.delete("actorType");
      else params.set("actorType", next.actorType);
    }
    if (next.dateFrom !== undefined) {
      if (!next.dateFrom) params.delete("dateFrom");
      else params.set("dateFrom", next.dateFrom);
    }
    if (next.dateTo !== undefined) {
      if (!next.dateTo) params.delete("dateTo");
      else params.set("dateTo", next.dateTo);
    }
    if (next.page !== undefined) {
      if (next.page <= 1) params.delete("page");
      else params.set("page", String(next.page));
    } else if (
      next.actorType !== undefined ||
      next.dateFrom !== undefined ||
      next.dateTo !== undefined
    ) {
      params.delete("page");
    }
    const qs = params.toString();
    router.push(qs ? `/admin/audit?${qs}` : "/admin/audit");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {ACTOR_FILTERS.map((filter) => {
            const active = actorType === filter.value;
            return (
              <button
                key={filter.value}
                type="button"
                onClick={() => setFilter({ actorType: filter.value })}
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

        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs text-muted">
            <span>From</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(event) => setFilter({ dateFrom: event.target.value })}
              className="h-10 rounded-full border border-border bg-white px-4 text-sm text-foreground outline-none ring-primary/30 focus:ring-2"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted">
            <span>To</span>
            <input
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(event) => setFilter({ dateTo: event.target.value })}
              className="h-10 rounded-full border border-border bg-white px-4 text-sm text-foreground outline-none ring-primary/30 focus:ring-2"
            />
          </label>
          {dateFrom || dateTo ? (
            <button
              type="button"
              onClick={() => setFilter({ dateFrom: "", dateTo: "" })}
              className="h-10 rounded-full border border-border px-4 text-sm font-medium text-foreground transition hover:bg-[#faf8f2]"
            >
              Clear dates
            </button>
          ) : null}
        </div>
      </div>

      <p className="text-sm text-muted">
        {total} event{total === 1 ? "" : "s"}
      </p>

      {items.length === 0 ? (
        <EmptyState
          title="No audit events yet"
          description="Mutations across the app will appear here as an append-only trail."
          variant="generic"
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border/80 bg-white">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-border/70 bg-[#faf8f2] text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">When</th>
                <th className="px-4 py-3 font-medium">What changed</th>
                <th className="px-4 py-3 font-medium">From</th>
                <th className="px-4 py-3 font-medium">To</th>
                <th className="px-4 py-3 font-medium">Actor</th>
                <th className="px-4 py-3 font-medium">Entity</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr
                  key={item.id}
                  tabIndex={0}
                  role="button"
                  onClick={() => setSelected(item)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setSelected(item);
                    }
                  }}
                  className="cursor-pointer border-b border-border/50 last:border-0 hover:bg-[#faf8f2]/60 focus-visible:bg-[#faf8f2] focus-visible:outline-none"
                >
                  <td className="whitespace-nowrap px-4 py-3 text-muted">
                    {formatDateTime(item.createdAt)}
                  </td>
                  <td className="max-w-[220px] px-4 py-3 font-medium text-foreground">
                    {item.whatChanged}
                  </td>
                  <td className="max-w-[180px] px-4 py-3">
                    <ValueCell value={item.from} />
                  </td>
                  <td className="max-w-[180px] px-4 py-3">
                    <ValueCell value={item.to} />
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                        actorStyles[item.actorType] ?? "bg-zinc-200 text-zinc-700"
                      }`}
                    >
                      {item.actorType}
                    </span>
                    <p className="mt-1 max-w-[220px] truncate text-xs text-muted">
                      {item.actorAdmin
                        ? `${item.actorAdmin.name} <${item.actorAdmin.email}>`
                        : item.actorLabel || "—"}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {item.entityType ? (
                      <>
                        <p className="font-medium text-foreground">{item.entityType}</p>
                        {item.entityId ? (
                          <p className="max-w-[160px] truncate font-mono text-xs">
                            {item.entityId}
                          </p>
                        ) : null}
                      </>
                    ) : (
                      "—"
                    )}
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

      <AuditDetailDialog item={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
