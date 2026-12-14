/**
 * One-time admin auth tokens: invite, forgot-password, password-change cancel.
 */
import { randomBytes } from "node:crypto";
import type { AdminAuthTokenType } from "@/generated/prisma/client";
import { prisma } from "@/services/db";
import { DomainError } from "@/utils/errors";
import { ADMIN_AUTH_TOKEN_TTL_MS } from "@/utils/constants";

function newToken() {
  return randomBytes(32).toString("hex");
}

function expiresAt(from = new Date()) {
  return new Date(from.getTime() + ADMIN_AUTH_TOKEN_TTL_MS);
}

/**
 * Invalidate unused tokens of a given type for an admin, then create a fresh one.
 */
export async function issueAdminAuthToken(opts: {
  adminId: string;
  type: AdminAuthTokenType;
  previousPasswordHash?: string | null;
}) {
  await prisma.adminAuthToken.updateMany({
    where: { adminId: opts.adminId, type: opts.type, usedAt: null },
    data: { usedAt: new Date() },
  });

  return prisma.adminAuthToken.create({
    data: {
      adminId: opts.adminId,
      type: opts.type,
      token: newToken(),
      expiresAt: expiresAt(),
      previousPasswordHash: opts.previousPasswordHash ?? null,
    },
  });
}

export async function findValidAdminAuthToken(
  token: string,
  type: AdminAuthTokenType,
) {
  const record = await prisma.adminAuthToken.findUnique({
    where: { token },
    include: {
      admin: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          status: true,
          passwordHash: true,
        },
      },
    },
  });
  if (!record || record.type !== type) return null;
  if (record.usedAt) return { record, state: "used" as const };
  if (record.expiresAt.getTime() < Date.now()) {
    return { record, state: "expired" as const };
  }
  return { record, state: "valid" as const };
}

export async function markAdminAuthTokenUsed(id: string) {
  return prisma.adminAuthToken.update({
    where: { id },
    data: { usedAt: new Date() },
  });
}

/** Invalidate all unused invite tokens for an admin (e.g. revoke invitation). */
export async function revokeAdminInviteTokens(adminId: string) {
  await prisma.adminAuthToken.updateMany({
    where: { adminId, type: "INVITE", usedAt: null },
    data: { usedAt: new Date() },
  });
}

export function requireAssignableInternalRole(
  role: string,
): asserts role is "ADMIN" | "SUPPORT" {
  if (role !== "ADMIN" && role !== "SUPPORT") {
    throw new DomainError("Choose Admin or Support.", "role");
  }
}
