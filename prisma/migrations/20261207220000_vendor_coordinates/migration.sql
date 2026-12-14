-- AlterTable
ALTER TABLE "Vendor" ADD COLUMN "latitude" DOUBLE PRECISION,
ADD COLUMN "longitude" DOUBLE PRECISION;

-- CreateIndex
CREATE INDEX "Vendor_status_latitude_longitude_idx" ON "Vendor"("status", "latitude", "longitude");
