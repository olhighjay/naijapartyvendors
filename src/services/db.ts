/**
 * Shared Prisma client for the whole app.
 *
 * Prisma 7 uses a driver adapter (`@prisma/adapter-pg`) on top of the `pg` Pool
 * instead of the old built-in connection engine.
 *
 * In development, Next.js hot-reload can re-evaluate this module many times.
 * We stash the client (and pool) on `globalThis` so we do not open a new DB
 * connection on every reload.
 *
 * After `prisma generate` adds models, a long-lived cached client can lack the
 * new delegates (e.g. `supportTicket`). We recreate when that happens.
 */
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "@/generated/prisma/client";

/**
 * Bump when an existing model's fields change (not only when models are added).
 * HMR otherwise keeps a PrismaClient whose embedded schema still selects dropped columns.
 */
const PRISMA_CLIENT_REVISION = 8;

/** Dev-only cache on the Node global object */
const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  prismaRevision?: number;
  pgPool?: Pool;
};

/**
 * Create a new PrismaClient wired to Postgres via `DATABASE_URL`.
 * Reuses an existing Pool from `globalThis` when present (dev).
 */
function createPrismaClient() {
  const pool =
    globalForPrisma.pgPool ??
    new Pool({
      connectionString: process.env.DATABASE_URL,
    });

  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.pgPool = pool;
  }

  return new PrismaClient({
    adapter: new PrismaPg(pool),
  });
}

function clientHasCurrentModels(client: PrismaClient) {
  // Keep this list in sync with models that must exist at runtime.
  // Prevents HMR from serving a pre-generate PrismaClient after schema changes.
  return Boolean(
    client.supportTicket &&
      client.supportMessage &&
      client.auditLog &&
      client.vendorVideo &&
      client.adminNotificationRead,
  );
}

function getPrismaClient() {
  const cached = globalForPrisma.prisma;
  if (
    cached &&
    globalForPrisma.prismaRevision === PRISMA_CLIENT_REVISION &&
    clientHasCurrentModels(cached)
  ) {
    return cached;
  }

  const client = createPrismaClient();
  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma = client;
    globalForPrisma.prismaRevision = PRISMA_CLIENT_REVISION;
  }
  return client;
}

/**
 * Import this everywhere you need the database: `import { prisma } from "@/services/db"`
 *
 * Proxy so each access goes through `getPrismaClient()` and can replace a stale
 * HMR-cached instance after `prisma generate`.
 */
export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop, _receiver) {
    const client = getPrismaClient();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
