import type { PrismaClient } from "../../src/generated/prisma/client";

export type SeedDb = PrismaClient;

/** Prefix for all demo seed slugs / emails so re-seeds stay idempotent. */
export const DEMO_PREFIX = "demo-";
