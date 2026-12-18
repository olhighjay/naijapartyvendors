/**
 * Lightweight metrics for the Support-role home dashboard.
 */
import { prisma } from "@/services/db";

export async function getSupportDashboardOverview() {
  const [needsReply, awaitingCustomer, closed, openTickets, liveVendors] =
    await Promise.all([
      prisma.supportTicket.count({ where: { status: "AWAITING_SUPPORT" } }),
      prisma.supportTicket.count({ where: { status: "AWAITING_CUSTOMER" } }),
      prisma.supportTicket.count({ where: { status: "CLOSED" } }),
      prisma.supportTicket.count({ where: { status: { not: "CLOSED" } } }),
      prisma.vendor.count({ where: { status: "APPROVED" } }),
    ]);

  return {
    needsReply,
    awaitingCustomer,
    closed,
    openTickets,
    liveVendors,
  };
}

export type SupportDashboardOverview = Awaited<
  ReturnType<typeof getSupportDashboardOverview>
>;
