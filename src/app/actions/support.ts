"use server";

import { revalidatePath } from "next/cache";
import {
  createSupportTicket,
  replyAsCustomer,
} from "@/services/support";
import { logAudit } from "@/services/audit";
import { DomainError } from "@/utils/errors";
import {
  failure,
  success,
  toRawObject,
  type ActionResult,
} from "@/utils/action-result";
import { AuditActions } from "@/utils/audit-actions";

function mapError<T = undefined>(error: unknown): ActionResult<T> {
  if (error instanceof DomainError) {
    return failure(error.message, error.field ? { [error.field]: error.message } : undefined);
  }
  console.error(error);
  return failure("Something went wrong. Please try again.");
}

export async function createSupportTicketAction(
  _prev: unknown,
  formData: FormData,
): Promise<ActionResult<{ publicToken: string }>> {
  const data = toRawObject(formData);
  try {
    const ticket = await createSupportTicket({
      requesterName: String(data.requesterName ?? ""),
      requesterEmail: String(data.requesterEmail ?? ""),
      subject: String(data.subject ?? ""),
      body: String(data.body ?? ""),
    });
    if (!ticket) return failure("Could not create the ticket.");
    revalidatePath("/admin/support");
    await logAudit({
      action: AuditActions.SUPPORT_TICKET_CREATE,
      actorType: "PUBLIC",
      actorLabel: `${ticket.requesterName} <${ticket.requesterEmail}>`,
      entityType: "SupportTicket",
      entityId: ticket.id,
      whatChanged: `Opened support ticket: ${ticket.subject}`,
    });
    return success({ publicToken: ticket.publicToken });
  } catch (error) {
    return mapError<{ publicToken: string }>(error);
  }
}

export async function customerReplySupportAction(
  _prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const data = toRawObject(formData);
  const token = String(data.token ?? "");
  try {
    const ticket = await replyAsCustomer({
      publicToken: token,
      body: String(data.body ?? ""),
    });
    revalidatePath(`/support/tickets/${token}`);
    revalidatePath("/admin/support");
    await logAudit({
      action: AuditActions.SUPPORT_TICKET_REPLY_CUSTOMER,
      actorType: "PUBLIC",
      actorLabel: ticket
        ? `${ticket.requesterName} <${ticket.requesterEmail}>`
        : null,
      entityType: "SupportTicket",
      entityId: ticket?.id,
      whatChanged: "Customer replied to support ticket",
    });
    return success();
  } catch (error) {
    return mapError(error);
  }
}
