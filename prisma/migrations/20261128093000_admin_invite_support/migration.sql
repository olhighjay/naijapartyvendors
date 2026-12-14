-- CreateEnum
CREATE TYPE "AdminAuthTokenType" AS ENUM ('INVITE', 'PASSWORD_RESET', 'PASSWORD_CHANGE_CANCEL');

-- AlterEnum AdminRole
ALTER TYPE "AdminRole" ADD VALUE 'SUPPORT';

-- AlterEnum AdminStatus
ALTER TYPE "AdminStatus" ADD VALUE 'INVITED';

-- AlterTable AdminUser
ALTER TABLE "AdminUser" ADD COLUMN "note" TEXT;
ALTER TABLE "AdminUser" ADD COLUMN "invitedAt" TIMESTAMP(3);
ALTER TABLE "AdminUser" ADD COLUMN "activatedAt" TIMESTAMP(3);

-- Backfill activatedAt for existing active accounts
UPDATE "AdminUser" SET "activatedAt" = "createdAt" WHERE "status" = 'ACTIVE' AND "activatedAt" IS NULL;

-- CreateTable
CREATE TABLE "AdminAuthToken" (
    "id" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "type" "AdminAuthTokenType" NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "previousPasswordHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminAuthToken_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AdminAuthToken_token_key" ON "AdminAuthToken"("token");

-- CreateIndex
CREATE INDEX "AdminAuthToken_adminId_type_idx" ON "AdminAuthToken"("adminId", "type");

-- AddForeignKey
ALTER TABLE "AdminAuthToken" ADD CONSTRAINT "AdminAuthToken_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "AdminUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;
