-- CreateEnum
CREATE TYPE "VerificationChannel" AS ENUM ('EMAIL', 'WHATSAPP');

-- AlterTable
ALTER TABLE "Vendor" ADD COLUMN "emailVerifiedAt" TIMESTAMP(3),
ADD COLUMN "whatsappVerifiedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "VendorVerification" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "channel" "VerificationChannel" NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "vendorId" TEXT NOT NULL,

    CONSTRAINT "VendorVerification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "VendorVerification_token_key" ON "VendorVerification"("token");

-- CreateIndex
CREATE INDEX "VendorVerification_vendorId_channel_idx" ON "VendorVerification"("vendorId", "channel");

-- CreateIndex
CREATE INDEX "VendorVerification_expiresAt_idx" ON "VendorVerification"("expiresAt");

-- AddForeignKey
ALTER TABLE "VendorVerification" ADD CONSTRAINT "VendorVerification_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "Vendor"("id") ON DELETE CASCADE ON UPDATE CASCADE;
