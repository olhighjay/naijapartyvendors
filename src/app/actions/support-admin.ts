"use server";

import { revalidatePath } from "next/cache";
import {
  closeSupportTicket,
  reopenSupportTicket,
  replyAsSupport,
} from "@/services/support";
import { adminAuditActor, logAudit } from "@/services/audit";
import { requirePermissionAction } from "@/lib/auth";
import { DomainError } from "@/utils/errors";
import {
  failure,
  success,
  toRawObject,
  type ActionResult,
} from "@/utils/action-result";
import { AuditActions } from "@/utils/audit-actions";

function mapError(error: unknown): ActionResult {
  if (error instanceof DomainError) {
    return failure(error.message, error.field ? { [error.field]: error.message } : undefined);
  }
  console.error(error);
  return failure("Something went wrong. Please try again.");
}

function revalidateTicket(ticketId: string, publicToken?: string | null) {
  revalidatePath("/admin/support");
  revalidatePath(`/admin/support/${ticketId}`);
  if (publicToken) revalidatePath(`/support/tickets/${publicToken}`);
}

export async function adminReplySupportAction(
  formData: FormData,
): Promise<ActionResult> {
  const admin = await requirePermissionAction("support.manage");
  const data = toRawObject(formData);
  const ticketId = String(data.ticketId ?? "");
  try {
    const ticket = await replyAsSupport({
      ticketId,
      body: String(data.body ?? ""),
      adminId: admin.id,
      adminName: admin.name,
    });
    revalidateTicket(ticketId, ticket?.publicToken);
    await logAudit({
      action: AuditActions.SUPPORT_TICKET_REPLY_ADMIN,
      ...adminAuditActor(admin),
      entityType: "SupportTicket",
      entityId: ticketId,
      whatChanged: `Replied to support ticket${ticket ? `: ${ticket.subject}` : ""}`,
    });
    return success();
  } catch (error) {
    return mapError(error);
  }
}

export async function adminCloseSupportAction(
  formData: FormData,
): Promise<ActionResult> {
  const admin = await requirePermissionAction("support.manage");
  const data = toRawObject(formData);
  const ticketId = String(data.ticketId ?? "");
  try {
    const ticket = await closeSupportTicket({
      ticketId,
      adminId: admin.id,
      notifyCustomer: data.notify !== "0",
    });
    revalidateTicket(ticketId, ticket?.publicToken);
    await logAudit({
      action: AuditActions.SUPPORT_TICKET_CLOSE,
      ...adminAuditActor(admin),
      entityType: "SupportTicket",
      entityId: ticketId,
      whatChanged: "Support ticket status",
      to: "CLOSED",
      metadata: ticket ? { subject: ticket.subject } : undefined,
    });
    return success();
  } catch (error) {
    return mapError(error);
  }
}

export async function adminReopenSupportAction(
  formData: FormData,
): Promise<ActionResult> {
  const admin = await requirePermissionAction("support.manage");
  const data = toRawObject(formData);
  const ticketId = String(data.ticketId ?? "");
  try {
    const ticket = await reopenSupportTicket(ticketId);
    revalidateTicket(ticketId, ticket?.publicToken);
    await logAudit({
      action: AuditActions.SUPPORT_TICKET_REOPEN,
      ...adminAuditActor(admin),
      entityType: "SupportTicket",
      entityId: ticketId,
      whatChanged: "Support ticket status",
      from: "CLOSED",
      to: ticket?.status ?? "OPEN",
      metadata: ticket ? { subject: ticket.subject } : undefined,
    });
    return success();
  } catch (error) {
    return mapError(error);
  }
}
