/**
 * Public support contact form — creates a ticket and emails the requester.
 */
"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createSupportTicketAction } from "@/app/actions/support";
import { FieldError } from "@/components/ui/FieldError";
import { useToastStore } from "@/stores/toast-store";
import type { ActionResult } from "@/utils/action-result";

const inputClass =
  "mt-1.5 w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none ring-primary/30 focus:ring-2";

export function SupportContactForm() {
  const router = useRouter();
  const showToast = useToastStore((state) => state.showToast);
  const [state, action, pending] = useActionState<
    ActionResult<{ publicToken: string }> | null,
    FormData
  >(createSupportTicketAction, null);

  useEffect(() => {
    if (!state) return;
    if (state.ok && state.data?.publicToken) {
      showToast("Support request sent. Check your email to continue the conversation.", "success");
      router.push(`/support/tickets/${state.data.publicToken}`);
      return;
    }
    if (!state.ok && state.error) showToast(state.error, "error");
  }, [state, showToast, router]);

  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form action={action} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="requesterName" className="text-sm font-medium">
            Your name
          </label>
          <input
            id="requesterName"
            name="requesterName"
            required
            disabled={pending}
            className={inputClass}
            autoComplete="name"
          />
          <FieldError message={fieldErrors?.requesterName} />
        </div>
        <div>
          <label htmlFor="requesterEmail" className="text-sm font-medium">
            Email
          </label>
          <input
            id="requesterEmail"
            name="requesterEmail"
            type="email"
            required
            disabled={pending}
            className={inputClass}
            autoComplete="email"
          />
          <FieldError message={fieldErrors?.requesterEmail} />
        </div>
      </div>

      <div>
        <label htmlFor="subject" className="text-sm font-medium">
          Subject
        </label>
        <input
          id="subject"
          name="subject"
          required
          disabled={pending}
          className={inputClass}
          placeholder="How can we help?"
        />
        <FieldError message={fieldErrors?.subject} />
      </div>

      <div>
        <label htmlFor="body" className="text-sm font-medium">
          Message
        </label>
        <textarea
          id="body"
          name="body"
          required
          rows={6}
          disabled={pending}
          className={inputClass}
          placeholder="Share as much detail as you can…"
        />
        <FieldError message={fieldErrors?.body} />
      </div>

      <p className="text-sm text-muted">
        After you submit, we email you a confirmation. You can keep replying from
        that email thread until support closes the ticket.
      </p>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
      >
        {pending ? "Sending…" : "Send support request"}
      </button>
    </form>
  );
}
