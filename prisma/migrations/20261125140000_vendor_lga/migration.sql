-- AlterTable
ALTER TABLE "Vendor" ADD COLUMN "lga" TEXT NOT NULL DEFAULT '';

-- Existing rows: copy city into lga when empty so older listings keep a locality value.
UPDATE "Vendor" SET "lga" = "city" WHERE "lga" = '' AND "city" <> '';
