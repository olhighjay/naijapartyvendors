/**
 * Inbound email webhook for support ticket replies.
 *
 * Configure your provider (Brevo inbound parsing, SendGrid Inbound Parse,
 * Mailgun Routes, Postmark Inbound, etc.) to POST here. Auth with header:
 *   Authorization: Bearer $SUPPORT_INBOUND_WEBHOOK_SECRET
 * or query: ?secret=$SUPPORT_INBOUND_WEBHOOK_SECRET
 *
 * Accepted JSON (flexible):
 * {
 *   "to": "support+TOKEN@domain",
 *   "from": "customer@example.com",
 *   "subject": "Re: …",
 *   "text": "plain body",
 *   "html": "<p>…</p>"   // optional fallback
 * }
 *
 * Brevo inbound parsing posts `{ items: [{ From, To, Recipients, RawTextBody, ... }] }`.
 * Also accepts multipart form fields: to, from, subject, text, html, email
 */
import { NextResponse } from "next/server";
import { logAudit } from "@/services/audit";
import { logger } from "@/services/logger";
import { replyAsCustomer } from "@/services/support";
import { DomainError } from "@/utils/errors";
import { AuditActions } from "@/utils/audit-actions";
import {
  extractInboundSupportMessages,
  inboundSupportBody,
  inboundSupportFromEmail,
} from "@/utils/support-inbound";

export const runtime = "nodejs";

function unauthorized() {
  return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
}

function verifySecret(request: Request) {
  const expected = process.env.SUPPORT_INBOUND_WEBHOOK_SECRET?.trim();
  if (!expected) {
    // Misconfigured — reject rather than accept open inbound
    return false;
  }
  const url = new URL(request.url);
  const querySecret = url.searchParams.get("secret");
  if (querySecret && querySecret === expected) return true;

  const auth = request.headers.get("authorization") ?? "";
  if (auth.toLowerCase().startsWith("bearer ")) {
    return auth.slice(7).trim() === expected;
  }
  const header = request.headers.get("x-support-inbound-secret");
  return header === expected;
}

async function parseRequest(request: Request): Promise<Record<string, unknown>> {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    return (await request.json()) as Record<string, unknown>;
  }
  if (
    contentType.includes("multipart/form-data") ||
    contentType.includes("application/x-www-form-urlencoded")
  ) {
    const form = await request.formData();
    const payload: Record<string, unknown> = {};
    for (const [key, value] of form.entries()) {
      if (typeof value === "string") payload[key] = value;
    }
    return payload;
  }
  const raw = await request.text();
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return { text: raw };
  }
}

async function ingestMessage(message: ReturnType<typeof extractInboundSupportMessages>[number]) {
  if (!message.token) {
    throw new DomainError("Missing support ticket token in recipient address.");
  }

  const body = inboundSupportBody(message);
  if (!body) {
    throw new DomainError("Empty message body.");
  }

  const fromEmail = inboundSupportFromEmail(message.from);
  const ticket = await replyAsCustomer({
    publicToken: message.token,
    body,
    fromEmail: fromEmail || undefined,
  });

  await logAudit({
    action: AuditActions.SUPPORT_TICKET_REPLY_CUSTOMER,
    actorType: "SYSTEM",
    actorLabel: fromEmail || ticket?.requesterEmail || null,
    entityType: "SupportTicket",
    entityId: ticket?.id,
    whatChanged: `Inbound email reply${ticket ? `: ${ticket.subject}` : ""}`,
    metadata: { via: "inbound_webhook" },
  });

  return ticket;
}

export async function POST(request: Request) {
  if (!verifySecret(request)) return unauthorized();

  try {
    const payload = await parseRequest(request);
    const messages = extractInboundSupportMessages(payload);
    if (messages.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Missing support ticket token in recipient address." },
        { status: 422 },
      );
    }

    const tickets = [];
    for (const message of messages) {
      tickets.push(await ingestMessage(message));
    }

    return NextResponse.json({ ok: true, count: tickets.length });
  } catch (error) {
    if (error instanceof DomainError) {
      const closed = error.message.toLowerCase().includes("closed");
      const missingToken = error.message.toLowerCase().includes("token");
      const empty = error.message.toLowerCase().includes("empty");
      const status = closed ? 409 : missingToken || empty ? 422 : 400;
      return NextResponse.json({ ok: false, error: error.message }, { status });
    }
    logger.error("support.inbound_failed", {
      errorMessage: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : null,
    });
    return NextResponse.json(
      { ok: false, error: "Could not process inbound email." },
      { status: 500 },
    );
  }
}
