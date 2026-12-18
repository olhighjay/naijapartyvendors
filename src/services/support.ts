/**
 * Support tickets: create, list, reply, close, and ingest email replies.
 */
import type { Prisma, SupportTicketStatus } from "@/generated/prisma/client";
import { prisma } from "@/services/db";
import {
  sendSupportClosedAutoReply,
  sendSupportTicketEmail,
} from "@/services/support-mail";
import { DomainError } from "@/utils/errors";
import {
  createSupportPublicToken,
  supportMessageId,
} from "@/utils/support";

const ticketInclude = {
  messages: { orderBy: { createdAt: "asc" as const } },
  assignedTo: { select: { id: true, name: true, email: true } },
  closedBy: { select: { id: true, name: true, email: true } },
} satisfies Prisma.SupportTicketInclude;

export type SupportTicketDetail = Prisma.SupportTicketGetPayload<{
  include: typeof ticketInclude;
}>;

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function stripQuotedReply(body: string) {
  const lines = body.replace(/\r\n/g, "\n").split("\n");
  const cutPatterns = [
    /^On .+ wrote:$/i,
    /^From:\s.+$/i,
    /^-{2,}\s*Original Message\s*-{2,}$/i,
    /^_{2,}$/,
    /^>+/,
  ];
  const kept: string[] = [];
  for (const line of lines) {
    if (cutPatterns.some((re) => re.test(line.trim()))) break;
    kept.push(line);
  }
  return kept.join("\n").trim();
}

async function previousMessageIds(ticketId: string) {
  const prior = await prisma.supportMessage.findMany({
    where: { ticketId, emailMessageId: { not: null } },
    orderBy: { createdAt: "asc" },
    select: { emailMessageId: true },
  });
  return prior
    .map((m) => m.emailMessageId)
    .filter((id): id is string => Boolean(id));
}

export async function createSupportTicket(input: {
  subject: string;
  body: string;
  requesterName: string;
  requesterEmail: string;
}) {
  const subject = input.subject.trim();
  const body = input.body.trim();
  const requesterName = input.requesterName.trim();
  const requesterEmail = normalizeEmail(input.requesterEmail);

  if (!requesterName) throw new DomainError("Name is required.", "requesterName");
  if (!requesterEmail || !requesterEmail.includes("@")) {
    throw new DomainError("A valid email is required.", "requesterEmail");
  }
  if (!subject) throw new DomainError("Subject is required.", "subject");
  if (!body) throw new DomainError("Message is required.", "body");
  if (subject.length > 160) throw new DomainError("Subject is too long.", "subject");
  if (body.length > 8000) throw new DomainError("Message is too long.", "body");

  const publicToken = createSupportPublicToken();

  const ticket = await prisma.$transaction(async (tx) => {
    const created = await tx.supportTicket.create({
      data: {
        publicToken,
        subject,
        requesterName,
        requesterEmail,
        status: "AWAITING_SUPPORT",
        lastMessageAt: new Date(),
      },
    });

    const message = await tx.supportMessage.create({
      data: {
        ticketId: created.id,
        body,
        authorType: "CUSTOMER",
        authorName: requesterName,
      },
    });

    const emailMessageId = supportMessageId(message.id);
    await tx.supportMessage.update({
      where: { id: message.id },
      data: { emailMessageId },
    });

    return { ticket: created, messageId: message.id, emailMessageId, body };
  });

  await sendSupportTicketEmail({
    to: requesterEmail,
    requesterName,
    subject,
    publicToken,
    messageId: ticket.messageId,
    intro: "We received your message:",
    quotedBody: body,
    outro: "Our team will reply here by email.",
  });

  return getSupportTicketById(ticket.ticket.id);
}

export async function listSupportTickets(options: {
  /** Exact status, ALL, or OPEN = any non-closed ticket */
  status?: SupportTicketStatus | "ALL";
  page?: number;
  pageSize?: number;
  search?: string;
} = {}) {
  const page = Math.max(1, Math.floor(options.page ?? 1));
  const pageSize = Math.min(50, Math.max(1, Math.floor(options.pageSize ?? 20)));
  const status = options.status && options.status !== "ALL" ? options.status : undefined;
  const search = options.search?.trim();

  // "Open" means every active ticket — create/reply flows use AWAITING_* not OPEN.
  const statusWhere: Prisma.SupportTicketWhereInput =
    status === "OPEN"
      ? { status: { not: "CLOSED" } }
      : status
        ? { status }
        : {};

  const where: Prisma.SupportTicketWhereInput = {
    ...statusWhere,
    ...(search
      ? {
          OR: [
            { subject: { contains: search, mode: "insensitive" } },
            { requesterName: { contains: search, mode: "insensitive" } },
            { requesterEmail: { contains: search, mode: "insensitive" } },
            { publicToken: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  // Promise.all (not $transaction): avoids adapter-pg concurrent queries on one Client.
  const [total, items] = await Promise.all([
    prisma.supportTicket.count({ where }),
    prisma.supportTicket.findMany({
      where,
      orderBy: [{ lastMessageAt: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        assignedTo: { select: { id: true, name: true } },
        _count: { select: { messages: true } },
      },
    }),
  ]);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getSupportTicketById(id: string) {
  return prisma.supportTicket.findUnique({
    where: { id },
    include: ticketInclude,
  });
}

export async function getSupportTicketByToken(publicToken: string) {
  return prisma.supportTicket.findUnique({
    where: { publicToken },
    include: ticketInclude,
  });
}

export async function replyAsSupport(input: {
  ticketId: string;
  body: string;
  adminId: string;
  adminName: string;
}) {
  const body = input.body.trim();
  if (!body) throw new DomainError("Reply cannot be empty.", "body");
  if (body.length > 8000) throw new DomainError("Reply is too long.", "body");

  const ticket = await prisma.supportTicket.findUnique({
    where: { id: input.ticketId },
  });
  if (!ticket) throw new DomainError("Ticket not found.");
  if (ticket.status === "CLOSED") {
    throw new DomainError("This ticket is closed. Reopen it before replying.");
  }

  const refs = await previousMessageIds(ticket.id);
  const inReplyTo = refs.at(-1) ?? null;

  const message = await prisma.$transaction(async (tx) => {
    const created = await tx.supportMessage.create({
      data: {
        ticketId: ticket.id,
        body,
        authorType: "SUPPORT",
        authorName: input.adminName,
        authorAdminId: input.adminId,
      },
    });
    const emailMessageId = supportMessageId(created.id);
    await tx.supportMessage.update({
      where: { id: created.id },
      data: { emailMessageId },
    });
    await tx.supportTicket.update({
      where: { id: ticket.id },
      data: {
        status: "AWAITING_CUSTOMER",
        lastMessageAt: new Date(),
        assignedToId: input.adminId,
      },
    });
    return { ...created, emailMessageId };
  });

  await sendSupportTicketEmail({
    to: ticket.requesterEmail,
    requesterName: ticket.requesterName,
    subject: ticket.subject,
    publicToken: ticket.publicToken,
    messageId: message.id,
    quotedBody: body,
    quoteLabel: "Message from support",
    inReplyTo,
    references: refs,
  });

  return getSupportTicketById(ticket.id);
}

export async function replyAsCustomer(input: {
  publicToken: string;
  body: string;
  /** When set, must match the ticket requester (email replies). */
  fromEmail?: string;
}) {
  const body = stripQuotedReply(input.body);
  if (!body) throw new DomainError("Reply cannot be empty.", "body");
  if (body.length > 8000) throw new DomainError("Reply is too long.", "body");

  const ticket = await prisma.supportTicket.findUnique({
    where: { publicToken: input.publicToken },
  });
  if (!ticket) throw new DomainError("Ticket not found.");

  if (input.fromEmail) {
    const from = normalizeEmail(input.fromEmail);
    if (from !== ticket.requesterEmail) {
      throw new DomainError("This email does not match the ticket requester.");
    }
  }

  if (ticket.status === "CLOSED") {
    await sendSupportClosedAutoReply({
      to: ticket.requesterEmail,
      requesterName: ticket.requesterName,
      subject: ticket.subject,
      publicToken: ticket.publicToken,
    });
    throw new DomainError(
      "This ticket is closed. Open a new support request if you still need help.",
    );
  }

  const refs = await previousMessageIds(ticket.id);
  const inReplyTo = refs.at(-1) ?? null;

  const message = await prisma.$transaction(async (tx) => {
    const created = await tx.supportMessage.create({
      data: {
        ticketId: ticket.id,
        body,
        authorType: "CUSTOMER",
        authorName: ticket.requesterName,
      },
    });
    const emailMessageId = supportMessageId(created.id);
    await tx.supportMessage.update({
      where: { id: created.id },
      data: { emailMessageId },
    });
    await tx.supportTicket.update({
      where: { id: ticket.id },
      data: {
        status: "AWAITING_SUPPORT",
        lastMessageAt: new Date(),
      },
    });
    return { ...created, emailMessageId };
  });

  // Acknowledgement to customer (keeps thread alive with correct Reply-To)
  await sendSupportTicketEmail({
    to: ticket.requesterEmail,
    requesterName: ticket.requesterName,
    subject: ticket.subject,
    publicToken: ticket.publicToken,
    messageId: message.id,
    intro: "Thanks — we received your reply:",
    quotedBody: body,
    inReplyTo,
    references: refs,
  });

  return getSupportTicketById(ticket.id);
}

export async function closeSupportTicket(input: {
  ticketId: string;
  adminId: string;
  notifyCustomer?: boolean;
}) {
  const ticket = await prisma.supportTicket.findUnique({
    where: { id: input.ticketId },
  });
  if (!ticket) throw new DomainError("Ticket not found.");
  if (ticket.status === "CLOSED") return getSupportTicketById(ticket.id);

  const refs = await previousMessageIds(ticket.id);
  const inReplyTo = refs.at(-1) ?? null;

  const message = await prisma.$transaction(async (tx) => {
    const created = await tx.supportMessage.create({
      data: {
        ticketId: ticket.id,
        body: "This ticket was closed by support.",
        authorType: "SYSTEM",
        authorName: "System",
        authorAdminId: input.adminId,
      },
    });
    const emailMessageId = supportMessageId(created.id);
    await tx.supportMessage.update({
      where: { id: created.id },
      data: { emailMessageId },
    });
    await tx.supportTicket.update({
      where: { id: ticket.id },
      data: {
        status: "CLOSED",
        closedAt: new Date(),
        closedById: input.adminId,
        lastMessageAt: new Date(),
      },
    });
    return { ...created, emailMessageId };
  });

  if (input.notifyCustomer !== false) {
    await sendSupportTicketEmail({
      to: ticket.requesterEmail,
      requesterName: ticket.requesterName,
      subject: ticket.subject,
      publicToken: ticket.publicToken,
      messageId: message.id,
      body: "Your support ticket has been closed. If you need more help, please open a new request.",
      inReplyTo,
      references: refs,
      closedNotice: true,
    });
  }

  return getSupportTicketById(ticket.id);
}

export async function reopenSupportTicket(ticketId: string) {
  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) throw new DomainError("Ticket not found.");
  if (ticket.status !== "CLOSED") return getSupportTicketById(ticketId);

  await prisma.supportTicket.update({
    where: { id: ticketId },
    data: {
      status: "AWAITING_SUPPORT",
      closedAt: null,
      closedById: null,
      lastMessageAt: new Date(),
    },
  });
  return getSupportTicketById(ticketId);
}
