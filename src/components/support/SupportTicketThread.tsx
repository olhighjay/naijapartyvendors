/**
 * Public ticket thread — customer can reply on the web while the ticket is open.
 */
"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { customerReplySupportAction } from "@/app/actions/support";
import { Badge } from "@/components/ui/Badge";
import { FieldError } from "@/components/ui/FieldError";
import { useToastStore } from "@/stores/toast-store";
import { formatDisplayDate } from "@/utils/format";
import { supportTicketStatusLabel } from "@/utils/support";
import type { ActionResult } from "@/utils/action-result";
import type {
  SupportMessageAuthor,
  SupportTicketStatus,
} from "@/generated/prisma/client";

export type PublicSupportMessage = {
  id: string;
  body: string;
  authorType: SupportMessageAuthor;
  authorName: string;
  createdAt: Date | string;
};

export type PublicSupportTicket = {
  publicToken: string;
  subject: string;
  requesterName: string;
  status: SupportTicketStatus;
  createdAt: Date | string;
  messages: PublicSupportMessage[];
};

function bubbleClass(authorType: SupportMessageAuthor) {
  switch (authorType) {
    case "SUPPORT":
      return "ml-4 sm:ml-10 bg-primary text-primary-foreground";
    case "CUSTOMER":
      return "mr-4 sm:mr-10 bg-[#f5f2ea] text-foreground";
    default:
      return "mx-2 bg-zinc-100 text-center text-sm text-zinc-700";
  }
}

export function SupportTicketThread({ ticket }: { ticket: PublicSupportTicket }) {
  const router = useRouter();
  const showToast = useToastStore((state) => state.showToast);
  const closed = ticket.status === "CLOSED";
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(
    customerReplySupportAction,
    null,
  );

  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      showToast("Reply sent.", "success");
      router.refresh();
      return;
    }
    if (state.error) showToast(state.error, "error");
  }, [state, showToast, router]);

  return (
    <div className="space-y-8">
      <header className="space-y-3 border-b border-border/70 pb-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">
            {ticket.subject}
          </h1>
          <Badge
            status={ticket.status}
            label={supportTicketStatusLabel(ticket.status)}
          />
        </div>
        <p className="text-sm text-muted">
          Opened {formatDisplayDate(ticket.createdAt)} · {ticket.requesterName}
        </p>
        {!closed ? (
          <p className="text-sm text-foreground/80">
            Prefer email? Reply to any message from our support address — we will
            keep the thread going until this ticket is closed.
          </p>
        ) : (
          <p className="text-sm text-foreground/80">
            This ticket is closed. Email replies are no longer accepted.{" "}
            <a href="/support" className="font-medium text-primary underline">
              Open a new request
            </a>{" "}
            if you still need help.
          </p>
        )}
      </header>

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

      {!closed ? (
        <form action={action} className="space-y-3">
          <input type="hidden" name="token" value={ticket.publicToken} />
          <label htmlFor="customer-reply" className="block text-sm font-medium">
            Add a reply
          </label>
          <textarea
            id="customer-reply"
            name="body"
            required
            rows={5}
            disabled={pending}
            className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none ring-primary/30 focus:ring-2 disabled:opacity-50"
            placeholder="Continue the conversation…"
          />
          <FieldError
            message={state && !state.ok ? state.fieldErrors?.body ?? state.error : undefined}
          />
          <button
            type="submit"
            disabled={pending}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
          >
            {pending ? "Sending…" : "Send reply"}
          </button>
        </form>
      ) : null}
    </div>
  );
}
