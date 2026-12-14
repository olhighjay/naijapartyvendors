-- CreateEnum
CREATE TYPE "RatingFlagReason" AS ENUM ('UNTRUE', 'MISLEADING', 'SPAM', 'OTHER');

-- CreateEnum
CREATE TYPE "ReviewerStatus" AS ENUM ('ACTIVE', 'BANNED');

-- Replace RatingStatus (greenfield — no rating rows to preserve)
CREATE TYPE "RatingStatus_new" AS ENUM ('PUBLISHED', 'FLAGGED', 'DELETED');

DELETE FROM "Rating";

ALTER TABLE "Rating" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Rating" ALTER COLUMN "status" TYPE "RatingStatus_new" USING ('PUBLISHED'::"RatingStatus_new");
DROP TYPE "RatingStatus";
ALTER TYPE "RatingStatus_new" RENAME TO "RatingStatus";
ALTER TABLE "Rating" ALTER COLUMN "status" SET DEFAULT 'PUBLISHED';

-- CreateTable Reviewer
CREATE TABLE "Reviewer" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "googleSub" TEXT NOT NULL,
    "status" "ReviewerStatus" NOT NULL DEFAULT 'ACTIVE',
    "bannedAt" TIMESTAMP(3),
    "banReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Reviewer_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Reviewer_email_key" ON "Reviewer"("email");
CREATE UNIQUE INDEX "Reviewer_googleSub_key" ON "Reviewer"("googleSub");

-- Reshape Rating
ALTER TABLE "Rating" DROP COLUMN "reviewerName";
ALTER TABLE "Rating" ADD COLUMN "flagReason" "RatingFlagReason";
ALTER TABLE "Rating" ADD COLUMN "flaggedAt" TIMESTAMP(3);
ALTER TABLE "Rating" ADD COLUMN "deletedAt" TIMESTAMP(3);
ALTER TABLE "Rating" ADD COLUMN "reviewerId" TEXT NOT NULL;
ALTER TABLE "Rating" ADD COLUMN "flaggedById" TEXT;

CREATE UNIQUE INDEX "Rating_vendorId_reviewerId_key" ON "Rating"("vendorId", "reviewerId");
CREATE INDEX "Rating_reviewerId_idx" ON "Rating"("reviewerId");

ALTER TABLE "Rating" ADD CONSTRAINT "Rating_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "Reviewer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Rating" ADD CONSTRAINT "Rating_flaggedById_fkey" FOREIGN KEY ("flaggedById") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;
