-- AlterTable
ALTER TABLE "AuditLog" ADD COLUMN "whatChanged" TEXT;
ALTER TABLE "AuditLog" ADD COLUMN "from" TEXT;
ALTER TABLE "AuditLog" ADD COLUMN "to" TEXT;

-- Backfill from legacy summary/action columns
UPDATE "AuditLog"
SET "whatChanged" = COALESCE(NULLIF("summary", ''), "action");

ALTER TABLE "AuditLog" ALTER COLUMN "whatChanged" SET NOT NULL;

-- Drop legacy summary (replaced by whatChanged / from / to)
ALTER TABLE "AuditLog" DROP COLUMN "summary";

-- CreateIndex
CREATE INDEX "AuditLog_whatChanged_createdAt_idx" ON "AuditLog"("whatChanged", "createdAt");
