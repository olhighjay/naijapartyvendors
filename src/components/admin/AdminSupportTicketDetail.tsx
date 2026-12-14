/**
 * Admin ticket thread: reply, close, and reopen.
 */
"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  adminCloseSupportAction,
  adminReopenSupportAction,
  adminReplySupportAction,
} from "@/app/actions/support-admin";
import { Badge } from "@/components/ui/Badge";
import { useToastStore } from "@/stores/toast-store";
import { formatDisplayDate } from "@/utils/format";
import { supportTicketStatusLabel } from "@/utils/support";
import type {
  SupportMessageAuthor,
  SupportTicketStatus,
} from "@/generated/prisma/client";

export type AdminSupportMessage = {
  id: string;
  body: string;
  authorType: SupportMessageAuthor;
  authorName: string;
  createdAt: Date | string;
};

export type AdminSupportTicket = {
  id: string;
  subject: string;
  requesterName: string;
  requesterEmail: string;
  status: SupportTicketStatus;
  publicToken: string;
  createdAt: Date | string;
  lastMessageAt: Date | string;
  closedAt: Date | string | null;
  assignedTo: { id: string; name: string; email: string } | null;
  closedBy: { id: string; name: string; email: string } | null;
  messages: AdminSupportMessage[];
};

function bubbleClass(authorType: SupportMessageAuthor) {
  switch (authorType) {
    case "SUPPORT":
      return "ml-8 bg-primary text-primary-foreground";
    case "CUSTOMER":
      return "mr-8 bg-[#f5f2ea] text-foreground";
    default:
      return "mx-4 bg-zinc-100 text-zinc-700 text-center text-sm";
  }
}

export function AdminSupportTicketDetail({ ticket }: { ticket: AdminSupportTicket }) {
  const router = useRouter();
  const showToast = useToastStore((state) => state.showToast);
  const [pending, startTransition] = useTransition();
  const closed = ticket.status === "CLOSED";

  function run(
    label: string,
    action: () => Promise<{ ok: boolean; error?: string }>,
  ) {
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        showToast(result.error ?? `Could not ${label}.`, "error");
        return;
      }
      showToast(`Ticket ${label}.`, "success");
      router.refresh();
    });
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-border/70 pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl font-semibold">{ticket.subject}</h1>
            <Badge
              status={ticket.status}
              label={supportTicketStatusLabel(ticket.status)}
            />
          </div>
          <p className="mt-2 text-sm text-muted">
            {ticket.requesterName} · {ticket.requesterEmail}
          </p>
          <p className="mt-1 text-xs text-muted">
            Opened {formatDisplayDate(ticket.createdAt)}
            {ticket.assignedTo ? ` · Assigned to ${ticket.assignedTo.name}` : ""}
            {ticket.closedAt
              ? ` · Closed ${formatDisplayDate(ticket.closedAt)}${
                  ticket.closedBy ? ` by ${ticket.closedBy.name}` : ""
                }`
              : ""}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {closed ? (
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                const formData = new FormData();
                formData.set("ticketId", ticket.id);
                run("reopened", () => adminReopenSupportAction(formData));
              }}
              className="rounded-full border border-border px-4 py-2 text-sm font-semibold disabled:opacity-50"
            >
              Reopen
            </button>
          ) : (
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                const formData = new FormData();
                formData.set("ticketId", ticket.id);
                run("closed", () => adminCloseSupportAction(formData));
              }}
              className="rounded-full border border-[#E85A4F]/40 px-4 py-2 text-sm font-semibold text-[#E85A4F] hover:bg-red-50 disabled:opacity-50"
            >
              Close ticket
            </button>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {ticket.messages.map((message) => (
          <div
            key={message.id}
            className={`rounded-2xl px-4 py-3 ${bubbleClass(message.authorType)}`}
          >
            <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2 text-xs opacity-80">
              <span className="font-semibold">{message.authorName}</span>
              <time dateTime={new Date(message.createdAt).toISOString()}>
                {formatDisplayDate(message.createdAt)}
              </time>
            </div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed">{message.body}</p>
          </div>
        ))}
      </div>

      {closed ? (
        <p className="rounded-2xl bg-zinc-100 px-4 py-3 text-sm text-zinc-700">
          This ticket is closed. Reopen it to send another reply. Customer email
          replies will get an automatic closed notice until then.
        </p>
      ) : (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const formData = new FormData(form);
            formData.set("ticketId", ticket.id);
            run("updated", () => adminReplySupportAction(formData));
            form.reset();
          }}
        >
          <label className="block text-sm font-medium" htmlFor="admin-support-reply">
            Reply to customer
          </label>
          <textarea
            id="admin-support-reply"
            name="body"
            required
            rows={5}
            disabled={pending}
            placeholder="Write your reply… The customer can keep responding by email until you close the ticket."
            className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none ring-primary/30 focus:ring-2 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={pending}
            className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
          >
            {pending ? "Sending…" : "Send reply"}
          </button>
        </form>
      )}
    </div>
  );
}
