/**
 * Append-only audit trail. Logging must never break the primary action.
 */
import { headers } from "next/headers";
import type { AuditActorType, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/services/db";
import { logger } from "@/services/logger";
import { auditChangeLabel } from "@/utils/audit-actions";
import { getClientIp } from "@/utils/request";

export type AuditInput = {
  action: string;
  /** Human-readable description of what changed. Defaults from action label. */
  whatChanged?: string | null;
  /** Previous value, when applicable. */
  from?: string | null;
  /** New value, when applicable. */
  to?: string | null;
  actorType: AuditActorType;
  actorLabel?: string | null;
  actorAdminId?: string | null;
  entityType?: string | null;
  entityId?: string | null;
  metadata?: Prisma.InputJsonValue;
  ip?: string | null;
  userAgent?: string | null;
};

export function adminAuditActor(admin: {
  id: string;
  email: string;
  name: string;
}): Pick<AuditInput, "actorType" | "actorAdminId" | "actorLabel"> {
  return {
    actorType: "ADMIN",
    actorAdminId: admin.id,
    actorLabel: `${admin.name} <${admin.email}>`,
  };
}

const SENSITIVE_KEYS = /pass(word)?|secret|token|hash|authorization|cookie/i;

/** Strip likely secrets from metadata before persistence. */
export function sanitizeAuditMetadata(
  value: unknown,
  depth = 0,
): Prisma.InputJsonValue | undefined {
  if (value === undefined || value === null) return undefined;
  if (depth > 4) return "[truncated]";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return value;
  }
  if (Array.isArray(value)) {
    return value
      .slice(0, 50)
      .map((item) => sanitizeAuditMetadata(item, depth + 1) ?? "[null]") as Prisma.InputJsonValue;
  }
  if (typeof value === "object") {
    const out: Record<string, Prisma.InputJsonValue> = {};
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.test(key)) {
        out[key] = "[redacted]";
        continue;
      }
      const cleaned = sanitizeAuditMetadata(nested, depth + 1);
      if (cleaned !== undefined) out[key] = cleaned;
    }
    return out;
  }
  return String(value);
}

export async function getAuditRequestContext() {
  try {
    const h = await headers();
    const ip = await getClientIp();
    const userAgent = h.get("user-agent");
    return { ip, userAgent };
  } catch {
    return { ip: null, userAgent: null };
  }
}

function normalizeValue(value: string | null | undefined): string | null {
  if (value == null) return null;
  const trimmed = String(value).trim();
  return trimmed.length ? trimmed : null;
}

/**
 * Persist an audit row. Errors are swallowed so callers stay reliable.
 */
export async function logAudit(input: AuditInput): Promise<void> {
  try {
    const request =
      input.ip !== undefined || input.userAgent !== undefined
        ? { ip: input.ip ?? null, userAgent: input.userAgent ?? null }
        : await getAuditRequestContext();

    const whatChanged =
      normalizeValue(input.whatChanged) ?? auditChangeLabel(input.action);

    const metadata = sanitizeAuditMetadata(input.metadata) as Prisma.InputJsonValue | undefined;

    await prisma.auditLog.create({
      data: {
        action: input.action,
        whatChanged,
        from: normalizeValue(input.from),
        to: normalizeValue(input.to),
        actorType: input.actorType,
        actorLabel: input.actorLabel ?? null,
        actorAdminId: input.actorAdminId ?? null,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
        metadata,
        ip: request.ip,
        userAgent: request.userAgent,
      },
    });

    logger.info("audit", {
      action: input.action,
      whatChanged,
      from: normalizeValue(input.from),
      to: normalizeValue(input.to),
      actorType: input.actorType,
      actorLabel: input.actorLabel ?? null,
      entityType: input.entityType ?? null,
      entityId: input.entityId ?? null,
      ip: request.ip,
    });
  } catch (error) {
    logger.error("audit.write_failed", {
      action: input.action,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

function parseDayBound(value: string | undefined, endOfDay: boolean): Date | undefined {
  const raw = value?.trim();
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return undefined;
  const [year, month, day] = raw.split("-").map(Number);
  // Interpret calendar days in Africa/Lagos (±1h DST not used; fixed +01:00)
  const iso = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}T${
    endOfDay ? "23:59:59.999" : "00:00:00.000"
  }+01:00`;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export async function listAuditLogs(options: {
  page?: number;
  pageSize?: number;
  actorType?: AuditActorType | "ALL";
  entityType?: string;
  /** Inclusive calendar day `YYYY-MM-DD` (Lagos). */
  dateFrom?: string;
  /** Inclusive calendar day `YYYY-MM-DD` (Lagos). */
  dateTo?: string;
} = {}) {
  const page = Math.max(1, Math.floor(options.page ?? 1));
  const pageSize = Math.min(100, Math.max(1, Math.floor(options.pageSize ?? 30)));
  const entityType = options.entityType?.trim();
  const actorType =
    options.actorType && options.actorType !== "ALL" ? options.actorType : undefined;
  const createdFrom = parseDayBound(options.dateFrom, false);
  const createdTo = parseDayBound(options.dateTo, true);

  const where: Prisma.AuditLogWhereInput = {
    ...(actorType ? { actorType } : {}),
    ...(entityType ? { entityType: { equals: entityType, mode: "insensitive" } } : {}),
    ...(createdFrom || createdTo
      ? {
          createdAt: {
            ...(createdFrom ? { gte: createdFrom } : {}),
            ...(createdTo ? { lte: createdTo } : {}),
          },
        }
      : {}),
  };

  const [total, items] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        actorAdmin: { select: { id: true, name: true, email: true, role: true } },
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
