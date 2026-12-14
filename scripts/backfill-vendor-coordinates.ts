/**
 * One-off: set latitude/longitude from LGA centroids where missing.
 * Usage: npx tsx scripts/backfill-vendor-coordinates.ts
 */
import { prisma } from "../src/services/db";
import { resolveLgaCentroid } from "../src/utils/nigeria-centroids";

async function main() {
  const vendors = await prisma.vendor.findMany({
    where: {
      OR: [{ latitude: null }, { longitude: null }],
    },
    select: { id: true, state: true, lga: true, businessName: true },
  });

  let updated = 0;
  for (const vendor of vendors) {
    const coords = resolveLgaCentroid(vendor.state, vendor.lga);
    if (!coords) {
      console.warn(`Skip ${vendor.businessName}: no centroid for ${vendor.state}/${vendor.lga}`);
      continue;
    }
    await prisma.vendor.update({
      where: { id: vendor.id },
      data: { latitude: coords.latitude, longitude: coords.longitude },
    });
    updated += 1;
  }

  console.log(`Updated ${updated} of ${vendors.length} vendors without coordinates.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
