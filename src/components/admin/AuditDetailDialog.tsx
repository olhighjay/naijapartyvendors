/**
 * Human-readable detail modal for a single audit trail row.
 */
"use client";

import { useEffect, useId, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { formatDisplayDate } from "@/utils/format";
import type { AdminAuditListItem } from "@/components/admin/AdminAuditList";

const actorStyles: Record<string, string> = {
  ADMIN: "bg-[#D8EFFF] text-[#1C5B4E]",
  PUBLIC: "bg-[#FDE9CE80] text-[#F79009]",
  REVIEWER: "bg-[#E8E4F8] text-[#5B4B8A]",
  SYSTEM: "bg-zinc-200 text-zinc-700",
};

const actorLabels: Record<string, string> = {
  ADMIN: "Admin",
  PUBLIC: "Public",
  REVIEWER: "Reviewer",
  SYSTEM: "System",
};

function formatDateTime(value: string) {
  const date = new Date(value);
  return `${formatDisplayDate(date)} · ${date.toLocaleTimeString("en-NG", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Lagos",
  })}`;
}

function humanizeRole(role: string) {
  return role
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function DetailRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-1 sm:grid-cols-[140px_1fr] sm:gap-4">
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
        {label}
      </dt>
      <dd className="min-w-0 break-words text-sm text-foreground">{children}</dd>
    </div>
  );
}

function displayValue(value: string | null | undefined) {
  if (value == null || !String(value).trim()) {
    return <span className="text-muted">—</span>;
  }
  return value;
}

export function AuditDetailDialog({
  item,
  onClose,
}: {
  item: AdminAuditListItem | null;
  onClose: () => void;
}) {
  const titleId = useId();

  useEffect(() => {
    if (!item) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  const actorName = item.actorAdmin?.name ?? item.actorLabel?.replace(/<.*>/, "").trim();
  const actorEmail = item.actorAdmin?.email ?? null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label="Dismiss dialog"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative max-h-[min(90vh,720px)] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl ring-1 ring-border"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-semibold text-foreground">
              Audit details
            </h2>
            <p className="mt-1 text-sm text-muted">{formatDateTime(item.createdAt)}</p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
              actorStyles[item.actorType] ?? "bg-zinc-200 text-zinc-700"
            }`}
          >
            {actorLabels[item.actorType] ?? item.actorType}
          </span>
        </div>

        <dl className="mt-5 space-y-4">
          <DetailRow label="What changed">{item.whatChanged}</DetailRow>
          <DetailRow label="Previous value">{displayValue(item.from)}</DetailRow>
          <DetailRow label="Current value">{displayValue(item.to)}</DetailRow>
          <DetailRow label="Who">{displayValue(actorName || actorEmail)}</DetailRow>
          {actorEmail && actorName ? (
            <DetailRow label="Email">{actorEmail}</DetailRow>
          ) : null}
          {item.actorAdmin ? (
            <DetailRow label="Role">{humanizeRole(item.actorAdmin.role)}</DetailRow>
          ) : null}
          {item.entityType ? (
            <DetailRow label="Related to">{item.entityType}</DetailRow>
          ) : null}
        </dl>

        <div className="mt-6 flex justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
