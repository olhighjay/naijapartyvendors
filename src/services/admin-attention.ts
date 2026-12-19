/**
 * Derived admin attention items:
 * vendors pending review, support needing a reply, new vendors, and new ratings.
 * Read state is stored per admin so the bell can show unread without duplicating events.
 */
import { prisma } from "@/services/db";
import type { AuthAdmin } from "@/types/auth";
import type { AdminAttention, AdminAttentionItem } from "@/types/admin-attention";
import { hasPermission } from "@/utils/admin-permissions";
import { AuditActions } from "@/utils/audit-actions";

const LIST_LIMIT = 20;
const EVENT_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;
/** Per-admin receipt: ratings page was opened, so the sidebar badge can reset. */
const RATINGS_PAGE_SEEN_KEY = "ratings.page_seen";

function vendorReviewKey(id: string, updatedAt: Date) {
  return `vendor.pending_review:${id}:${updatedAt.getTime()}`;
}

function vendorCreatedKey(id: string) {
  return `vendor.created:${id}`;
}

function supportKey(id: string, lastMessageAt: Date) {
  return `support.awaiting:${id}:${lastMessageAt.getTime()}`;
}

function ratingKey(id: string) {
  return `rating.created:${id}`;
}

function eventSince() {
  return new Date(Date.now() - EVENT_WINDOW_MS);
}

function vendorCreatedTitle(action?: string) {
  if (action === AuditActions.VENDOR_REGISTER) return "New vendor registered";
  if (action === AuditActions.VENDOR_CREATE) return "New vendor added";
  return "New vendor";
}

function ratingBody(score: number, vendorName: string, reviewerName: string) {
  const stars = score === 1 ? "1 star" : `${score} stars`;
  return `${reviewerName}: ${stars} for ${vendorName}`;
}

async function loadAttentionDraft(admin: AuthAdmin) {
  const canVendors = hasPermission(admin.role, "vendors.read");
  const canSupport = hasPermission(admin.role, "support.manage");
  const canRatings = hasPermission(admin.role, "ratings.read");
  const since = eventSince();

  const [pendingVendors, awaitingTickets, recentVendors, recentRatings] =
    await Promise.all([
      canVendors
        ? prisma.vendor.findMany({
            where: { status: "PENDING", emailVerifiedAt: { not: null } },
            select: {
              id: true,
              businessName: true,
              updatedAt: true,
            },
            orderBy: { updatedAt: "desc" },
          })
        : Promise.resolve([]),
      canSupport
        ? prisma.supportTicket.findMany({
            where: { status: { in: ["OPEN", "AWAITING_SUPPORT"] } },
            select: {
              id: true,
              subject: true,
              requesterName: true,
              lastMessageAt: true,
            },
            orderBy: { lastMessageAt: "desc" },
          })
        : Promise.resolve([]),
      canVendors
        ? prisma.vendor.findMany({
            where: { createdAt: { gte: since } },
            select: {
              id: true,
              businessName: true,
              createdAt: true,
            },
            orderBy: { createdAt: "desc" },
          })
        : Promise.resolve([]),
      canRatings
        ? prisma.rating.findMany({
            where: {
              createdAt: { gte: since },
              status: { not: "DELETED" },
            },
            select: {
              id: true,
              score: true,
              createdAt: true,
              vendor: { select: { businessName: true } },
              reviewer: { select: { name: true } },
            },
            orderBy: { createdAt: "desc" },
          })
        : Promise.resolve([]),
    ]);

  const recentVendorIds = recentVendors.map((vendor) => vendor.id);
  const vendorCreateAudits =
    recentVendorIds.length === 0
      ? []
      : await prisma.auditLog.findMany({
          where: {
            entityId: { in: recentVendorIds },
            action: {
              in: [AuditActions.VENDOR_REGISTER, AuditActions.VENDOR_CREATE],
            },
          },
          select: { entityId: true, action: true },
        });
  const vendorCreateAction = new Map(
    vendorCreateAudits
      .filter((row) => row.entityId)
      .map((row) => [row.entityId as string, row.action]),
  );

  const [vendorsPendingReview, supportAwaiting, ratingsUnread] = await Promise.all([
    canVendors
      ? prisma.vendor.count({
          where: { status: "PENDING", emailVerifiedAt: { not: null } },
        })
      : Promise.resolve(0),
    canSupport
      ? prisma.supportTicket.count({
          where: { status: { in: ["OPEN", "AWAITING_SUPPORT"] } },
        })
      : Promise.resolve(0),
    canRatings ? countRatingsSinceLastVisit(admin.id, since) : Promise.resolve(0),
  ]);

  const draft: Omit<AdminAttentionItem, "unread">[] = [
    ...pendingVendors.map((vendor) => ({
      key: vendorReviewKey(vendor.id, vendor.updatedAt),
      kind: "vendor" as const,
      title: "Vendor pending review",
      body: vendor.businessName,
      href: `/admin/vendors/${vendor.id}`,
      createdAt: vendor.updatedAt.toISOString(),
    })),
    ...awaitingTickets.map((ticket) => ({
      key: supportKey(ticket.id, ticket.lastMessageAt),
      kind: "support" as const,
      title: "Support needs a reply",
      body: `${ticket.requesterName}: ${ticket.subject}`,
      href: `/admin/support/${ticket.id}`,
      createdAt: ticket.lastMessageAt.toISOString(),
    })),
    ...recentVendors.map((vendor) => ({
      key: vendorCreatedKey(vendor.id),
      kind: "vendor" as const,
      title: vendorCreatedTitle(vendorCreateAction.get(vendor.id)),
      body: vendor.businessName,
      href: `/admin/vendors/${vendor.id}`,
      createdAt: vendor.createdAt.toISOString(),
    })),
    ...recentRatings.map((rating) => ({
      key: ratingKey(rating.id),
      kind: "rating" as const,
      title: "New rating",
      body: ratingBody(
        rating.score,
        rating.vendor.businessName,
        rating.reviewer.name,
      ),
      href: "/admin/ratings",
      createdAt: rating.createdAt.toISOString(),
    })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return { draft, vendorsPendingReview, supportAwaiting, ratingsUnread };
}

async function countRatingsSinceLastVisit(adminId: string, fallbackSince: Date) {
  const seen = await prisma.adminNotificationRead.findUnique({
    where: { adminId_key: { adminId, key: RATINGS_PAGE_SEEN_KEY } },
    select: { readAt: true },
  });
  return prisma.rating.count({
    where: {
      status: { not: "DELETED" },
      createdAt: seen ? { gt: seen.readAt } : { gte: fallbackSince },
    },
  });
}

export async function getAdminAttention(
  admin: AuthAdmin,
): Promise<AdminAttention> {
  const { draft, vendorsPendingReview, supportAwaiting, ratingsUnread } =
    await loadAttentionDraft(admin);

  const keys = draft.map((item) => item.key);
  const reads =
    keys.length === 0
      ? []
      : await prisma.adminNotificationRead.findMany({
          where: { adminId: admin.id, key: { in: keys } },
          select: { key: true },
        });
  const readKeys = new Set(reads.map((row) => row.key));

  const unreadCount = draft.filter((item) => !readKeys.has(item.key)).length;
  const items = draft.slice(0, LIST_LIMIT).map((item) => ({
    ...item,
    unread: !readKeys.has(item.key),
  }));

  return {
    unreadCount,
    vendorsPendingReview,
    supportAwaiting,
    ratingsUnread,
    items,
  };
}

/** Record that this admin opened Ratings so the sidebar badge can clear. */
export async function markRatingsPageSeen(admin: AuthAdmin) {
  if (!hasPermission(admin.role, "ratings.read")) return;

  const now = new Date();
  await prisma.adminNotificationRead.upsert({
    where: {
      adminId_key: { adminId: admin.id, key: RATINGS_PAGE_SEEN_KEY },
    },
    create: { adminId: admin.id, key: RATINGS_PAGE_SEEN_KEY, readAt: now },
    update: { readAt: now },
  });

  const recentRatings = await prisma.rating.findMany({
    where: {
      createdAt: { gte: eventSince() },
      status: { not: "DELETED" },
    },
    select: { id: true },
  });
  await markAdminNotificationsRead(
    admin.id,
    recentRatings.map((rating) => ratingKey(rating.id)),
  );
}

export async function markAdminNotificationsRead(
  adminId: string,
  keys: string[],
) {
  const unique = [...new Set(keys.map((key) => key.trim()).filter(Boolean))];
  if (unique.length === 0) return;
  await prisma.adminNotificationRead.createMany({
    data: unique.map((key) => ({ adminId, key })),
    skipDuplicates: true,
  });
}

export async function markAllAdminNotificationsRead(admin: AuthAdmin) {
  const attention = await getAdminAttention(admin);
  const { draft } = await loadAttentionDraft(admin);
  await markAdminNotificationsRead(
    admin.id,
    draft.map((item) => item.key),
  );
  await markRatingsPageSeen(admin);
  return {
    ...attention,
    unreadCount: 0,
    ratingsUnread: 0,
    items: attention.items.map((item) => ({ ...item, unread: false })),
  };
}
