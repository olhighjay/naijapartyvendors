"use server";

import { requireAdmin } from "@/lib/auth";
import {
  getAdminAttention,
  markAdminNotificationsRead,
  markAllAdminNotificationsRead,
  markRatingsPageSeen,
} from "@/services/admin-attention";

export async function markAdminNotificationsReadAction(keys: string[]) {
  const admin = await requireAdmin();
  await markAdminNotificationsRead(admin.id, keys);
  return getAdminAttention(admin);
}

export async function markAllAdminNotificationsReadAction() {
  const admin = await requireAdmin();
  return markAllAdminNotificationsRead(admin);
}

export async function markRatingsPageSeenAction() {
  const admin = await requireAdmin();
  await markRatingsPageSeen(admin);
  return getAdminAttention(admin);
}
