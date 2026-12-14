import path from "node:path";
import { config as loadEnv } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { Pool } from "pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { seedDemoActivity } from "./seeds/activity";
import { seedDemoRatings } from "./seeds/ratings";
import { seedDemoVendors } from "./seeds/vendors";

// Prefer the project .env over stale Docker container env (Compose only
// injects SEED_* when the container is created/recreated).
loadEnv({ path: path.resolve(process.cwd(), ".env"), override: true });

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required to seed the database.");
}

const pool = new Pool({ connectionString });
const prisma = new PrismaClient({
  adapter: new PrismaPg(pool),
});

const STARTER_CATEGORIES = [
  "Catering",
  "Small chops and grills",
  "Cakes and desserts",
  "Drinks, cocktails, and bar",
  "Event decoration",
  "Balloons and props",
  "Photography and videography",
  "DJ and music",
  "MC and hosts",
  "Makeup, hair, and gele",
  "Ushers and coordination",
  "Halls and venues",
  "Rentals — chairs, tables, canopies, cooling",
  "Printing, souvenirs, and gifts",
  "Event planning",
  "Security",
] as const;

function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const DEFAULT_SETTINGS: Array<{ key: string; value: string }> = [
  { key: "siteName", value: "Naija Party Vendors" },
  {
    key: "heroTitle",
    value: "Find the right vendors for your next celebration",
  },
  {
    key: "heroSupportingSentence",
    value:
      "Browse trusted event vendors across Nigeria, compare photos and ratings, then continue on WhatsApp.",
  },
  {
    key: "aboutText",
    value:
      "Naija Party Vendors is a public directory of businesses that serve events and parties in Nigeria. Visitors browse approved listings and enquire on WhatsApp. Vendors submit a listing for review; administrators publish and maintain every public profile.",
  },
  { key: "contactEmail", value: "" },
  { key: "contactPhone", value: "" },
  {
    key: "whatsappMessageTemplate",
    value:
      "Hello {business name}, I found you on Naija Party Vendors and I would like to enquire about your services.",
  },
];

async function seedSuperAdmin() {
  const email = process.env.SEED_SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_SUPER_ADMIN_PASSWORD;
  const name = (process.env.SEED_SUPER_ADMIN_NAME ?? "Super Admin").trim();

  if (!email || !password) {
    throw new Error(
      "SEED_SUPER_ADMIN_EMAIL and SEED_SUPER_ADMIN_PASSWORD are required.",
    );
  }

  if (password.length < 10) {
    throw new Error("SEED_SUPER_ADMIN_PASSWORD must be at least 10 characters.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const data = {
    name,
    email,
    passwordHash,
    role: "SUPER_ADMIN" as const,
    status: "ACTIVE" as const,
  };

  // Prefer updating the existing SUPER_ADMIN so email/password/name changes
  // in .env actually apply (upsert-by-email alone would create a second admin).
  const existingSuper = await prisma.adminUser.findFirst({
    where: { role: "SUPER_ADMIN" },
    orderBy: { createdAt: "asc" },
  });

  if (existingSuper) {
    if (existingSuper.email !== email) {
      const emailTaken = await prisma.adminUser.findUnique({ where: { email } });
      if (emailTaken && emailTaken.id !== existingSuper.id) {
        throw new Error(
          `Cannot set SEED_SUPER_ADMIN_EMAIL to ${email}: another admin already uses it.`,
        );
      }
    }
    await prisma.adminUser.update({
      where: { id: existingSuper.id },
      data,
    });
    console.log(`Updated SUPER_ADMIN ${existingSuper.email} → ${email}`);
    return;
  }

  await prisma.adminUser.upsert({
    where: { email },
    update: data,
    create: data,
  });
  console.log(`Created SUPER_ADMIN ${email}`);
}

async function seedCategories() {
  for (const [index, name] of STARTER_CATEGORIES.entries()) {
    const slug = slugify(name);

    await prisma.category.upsert({
      where: { slug },
      update: {
        name,
        sortOrder: index + 1,
        isActive: true,
      },
      create: {
        name,
        slug,
        description: "",
        sortOrder: index + 1,
        isActive: true,
      },
    });
  }
}

async function seedSettings() {
  for (const setting of DEFAULT_SETTINGS) {
    await prisma.siteSetting.upsert({
      where: { key: setting.key },
      update: { value: setting.value },
      create: setting,
    });
  }
}

/**
 * Demo marketplace data (vendors, ratings, profile/WhatsApp activity).
 * Set SEED_DEMO_DATA=false to skip.
 */
async function seedDemoData() {
  const enabled = (process.env.SEED_DEMO_DATA ?? "true").trim().toLowerCase();
  if (enabled === "0" || enabled === "false" || enabled === "no") {
    console.log("Skipping demo data (SEED_DEMO_DATA is disabled).");
    return;
  }

  await seedDemoVendors(prisma);
  await seedDemoRatings(prisma);
  await seedDemoActivity(prisma);
}

async function main() {
  await seedSuperAdmin();
  await seedCategories();
  await seedSettings();
  await seedDemoData();
}

main()
  .then(async () => {
    await prisma.$disconnect();
    await pool.end();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    await pool.end();
    process.exit(1);
  });
