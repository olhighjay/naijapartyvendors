"use server";

import { requireAdmin } from "@/lib/auth";
import {
  getAdminAttention,
  markAdminNotificationsRead,
  markAllAdminNotificationsRead,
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
