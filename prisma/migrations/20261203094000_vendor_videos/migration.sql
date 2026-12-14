-- CreateTable
CREATE TABLE "VendorVideo" (
    "id" TEXT NOT NULL,
    "storagePath" TEXT NOT NULL,
    "durationSeconds" DOUBLE PRECISION NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "vendorId" TEXT NOT NULL,

    CONSTRAINT "VendorVideo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VendorVideo_vendorId_sortOrder_idx" ON "VendorVideo"("vendorId", "sortOrder");

-- AddForeignKey
ALTER TABLE "VendorVideo" ADD CONSTRAINT "VendorVideo_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "Vendor"("id") ON DELETE CASCADE ON UPDATE CASCADE;
