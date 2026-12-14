/**
 * Inbound email webhook for support ticket replies.
 *
 * Configure your provider (SendGrid Inbound Parse, Mailgun Routes, Postmark
 * Inbound, etc.) to POST here. Auth with header:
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
 * Also accepts multipart form fields: to, from, subject, text, html, email
 */
import { NextResponse } from "next/server";
import { logAudit } from "@/services/audit";
import { logger } from "@/services/logger";
import { replyAsCustomer } from "@/services/support";
import { DomainError } from "@/utils/errors";
import { AuditActions } from "@/utils/audit-actions";
import { extractSupportTokenFromAddress } from "@/utils/support";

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

function htmlToText(html: string) {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

function firstAddress(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value) && typeof value[0] === "string") return value[0];
  if (value && typeof value === "object" && "email" in value) {
    const email = (value as { email?: unknown }).email;
    if (typeof email === "string") return email;
  }
  return "";
}

function extractFromPayload(payload: Record<string, unknown>) {
  const to =
    firstAddress(payload.to) ||
    firstAddress(payload.To) ||
    firstAddress(payload.recipient) ||
    firstAddress(payload.envelope_to) ||
    "";
  const from =
    firstAddress(payload.from) ||
    firstAddress(payload.From) ||
    firstAddress(payload.sender) ||
    firstAddress(payload.envelope_from) ||
    "";
  const text =
    (typeof payload.text === "string" && payload.text) ||
    (typeof payload["body-plain"] === "string" && payload["body-plain"]) ||
    (typeof payload.stripped_text === "string" && payload.stripped_text) ||
    "";
  const html =
    (typeof payload.html === "string" && payload.html) ||
    (typeof payload["body-html"] === "string" && payload["body-html"]) ||
    (typeof payload.stripped_html === "string" && payload.stripped_html) ||
    "";

  return { to, from, text, html };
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

export async function POST(request: Request) {
  if (!verifySecret(request)) return unauthorized();

  try {
    const payload = await parseRequest(request);
    const { to, from, text, html } = extractFromPayload(payload);
    const token =
      extractSupportTokenFromAddress(to) ||
      (typeof payload.token === "string" ? payload.token : null);

    if (!token) {
      return NextResponse.json(
        { ok: false, error: "Missing support ticket token in recipient address." },
        { status: 422 },
      );
    }

    const body = (text || htmlToText(html)).trim();
    if (!body) {
      return NextResponse.json(
        { ok: false, error: "Empty message body." },
        { status: 422 },
      );
    }

    const fromEmail = from.match(/[\w.+-]+@[\w.-]+\.\w+/)?.[0] ?? from;

    const ticket = await replyAsCustomer({
      publicToken: token,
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

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof DomainError) {
      const closed = error.message.toLowerCase().includes("closed");
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: closed ? 409 : 400 },
      );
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
