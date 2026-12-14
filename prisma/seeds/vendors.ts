/**
 * Demo vendors across categories, states, and statuses.
 */
import type { Prisma } from "../../src/generated/prisma/client";
import { DEMO_PREFIX, type SeedDb } from "./types";

type DemoVendor = {
  businessName: string;
  slug: string;
  description: string;
  status: "APPROVED" | "PENDING" | "REJECTED" | "SUSPENDED";
  categorySlug: string;
  state: string;
  lga: string;
  city: string;
  address: string;
  whatsappNumber: string;
  email: string;
  priceNote: string;
  minPrice: number;
  maxPrice: number;
  services: string[];
  instagram?: string;
  website?: string;
  rejectionReason?: string;
  /** Relative month offset for createdAt (negative = past). */
  createdMonthsAgo: number;
  imageCount: number;
};

function slugifyCategory(name: string) {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const DEMO_VENDORS: DemoVendor[] = [
  {
    businessName: "Lagos Feast & Co.",
    slug: `${DEMO_PREFIX}lagos-feast-co`,
    description:
      "Premium catering for weddings and corporate events across Lagos. From small chops to full buffet service.",
    status: "APPROVED",
    categorySlug: slugifyCategory("Catering"),
    state: "Lagos",
    lga: "Ikeja",
    city: "Ikeja",
    address: "12 Allen Avenue",
    whatsappNumber: "2348011110001",
    email: "hello@lagosfeast.demo",
    priceNote: "From ₦150,000 per event",
    minPrice: 150000,
    maxPrice: 2500000,
    services: ["Buffet", "Small chops", "Live stations"],
    instagram: "lagosfeastco",
    website: "https://example.com/lagos-feast",
    createdMonthsAgo: 10,
    imageCount: 4,
  },
  {
    businessName: "Golden Bloom Events",
    slug: `${DEMO_PREFIX}golden-bloom-events`,
    description:
      "Floral design and full venue decoration for traditional and white weddings.",
    status: "APPROVED",
    categorySlug: slugifyCategory("Event decoration"),
    state: "Lagos",
    lga: "Eti-Osa",
    city: "Lekki",
    address: "Admiralty Way",
    whatsappNumber: "2348011110002",
    email: "book@goldenbloom.demo",
    priceNote: "Packages from ₦200,000",
    minPrice: 200000,
    maxPrice: 3000000,
    services: ["Floral arches", "Table styling", "Backdrop"],
    instagram: "goldenbloomng",
    createdMonthsAgo: 8,
    imageCount: 5,
  },
  {
    businessName: "Pepper & Palm Catering",
    slug: `${DEMO_PREFIX}pepper-palm-catering`,
    description:
      "Home-style Nigerian dishes and grill platters for birthdays and naming ceremonies.",
    status: "APPROVED",
    categorySlug: slugifyCategory("Small chops and grills"),
    state: "Oyo",
    lga: "Ibadan North",
    city: "Ibadan",
    address: "Bodija",
    whatsappNumber: "2348011110003",
    email: "orders@pepperpalm.demo",
    priceNote: "From ₦80,000",
    minPrice: 80000,
    maxPrice: 900000,
    services: ["Asun", "Suya platters", "Finger foods"],
    createdMonthsAgo: 6,
    imageCount: 3,
  },
  {
    businessName: "Lens & Light Studio",
    slug: `${DEMO_PREFIX}lens-light-studio`,
    description:
      "Wedding photography and cinematic highlight films for couples in Abuja and beyond.",
    status: "APPROVED",
    categorySlug: slugifyCategory("Photography and videography"),
    state: "FCT",
    lga: "Municipal Area Council",
    city: "Abuja",
    address: "Wuse II",
    whatsappNumber: "2348011110004",
    email: "studio@lenslight.demo",
    priceNote: "From ₦250,000",
    minPrice: 250000,
    maxPrice: 1800000,
    services: ["Coverage", "Drone", "Same-day edit"],
    instagram: "lenslightabuja",
    createdMonthsAgo: 7,
    imageCount: 6,
  },
  {
    businessName: "Beatwave DJ Collective",
    slug: `${DEMO_PREFIX}beatwave-dj`,
    description:
      "DJ and sound for receptions, clubs, and outdoor festivals with wireless mics included.",
    status: "APPROVED",
    categorySlug: slugifyCategory("DJ and music"),
    state: "Rivers",
    lga: "Port Harcourt",
    city: "Port Harcourt",
    address: "GRA Phase 2",
    whatsappNumber: "2348011110005",
    email: "bookings@beatwave.demo",
    priceNote: "From ₦120,000",
    minPrice: 120000,
    maxPrice: 600000,
    services: ["DJ set", "MC support", "LED lighting"],
    createdMonthsAgo: 5,
    imageCount: 3,
  },
  {
    businessName: "Savory Roots Delight",
    slug: `${DEMO_PREFIX}savory-roots-delight`,
    description:
      "Custom celebration cakes, cupcakes, and dessert tables with nationwide delivery options.",
    status: "APPROVED",
    categorySlug: slugifyCategory("Cakes and desserts"),
    state: "Lagos",
    lga: "Surulere",
    city: "Surulere",
    address: "Adeniran Ogunsanya",
    whatsappNumber: "2348011110006",
    email: "cake@savoryroots.demo",
    priceNote: "Cakes from ₦45,000",
    minPrice: 45000,
    maxPrice: 450000,
    services: ["Wedding cakes", "Cupcakes", "Dessert table"],
    createdMonthsAgo: 4,
    imageCount: 4,
  },
  {
    businessName: "Aura Makeup House",
    slug: `${DEMO_PREFIX}aura-makeup-house`,
    description:
      "Bridal makeup, gele tying, and glam squads for traditional ceremonies.",
    status: "APPROVED",
    categorySlug: slugifyCategory("Makeup, hair, and gele"),
    state: "Lagos",
    lga: "Kosofe",
    city: "Maryland",
    address: "Mobolaji Bank Anthony Way",
    whatsappNumber: "2348011110007",
    email: "glam@auramakeup.demo",
    priceNote: "From ₦60,000",
    minPrice: 60000,
    maxPrice: 350000,
    services: ["Bridal glam", "Gele", "Touch-ups"],
    createdMonthsAgo: 3,
    imageCount: 3,
  },
  {
    businessName: "Canopy Kings Rentals",
    slug: `${DEMO_PREFIX}canopy-kings-rentals`,
    description:
      "Chairs, tables, canopies, and cooling fans for outdoor and indoor parties.",
    status: "APPROVED",
    categorySlug: slugifyCategory("Rentals — chairs, tables, canopies, cooling"),
    state: "Ogun",
    lga: "Abeokuta South",
    city: "Abeokuta",
    address: "Ibara",
    whatsappNumber: "2348011110008",
    email: "hire@canopykings.demo",
    priceNote: "From ₦35,000",
    minPrice: 35000,
    maxPrice: 800000,
    services: ["Canopies", "Chiavari chairs", "Industrial fans"],
    createdMonthsAgo: 9,
    imageCount: 2,
  },
  {
    businessName: "Palm Court Venue",
    slug: `${DEMO_PREFIX}palm-court-venue`,
    description:
      "Elegant indoor hall with generator backup, parking, and optional décor packages.",
    status: "APPROVED",
    categorySlug: slugifyCategory("Halls and venues"),
    state: "Lagos",
    lga: "Alimosho",
    city: "Ikotun",
    address: "Egbe Road",
    whatsappNumber: "2348011110009",
    email: "events@palmcourt.demo",
    priceNote: "Hall hire from ₦400,000",
    minPrice: 400000,
    maxPrice: 2000000,
    services: ["Hall hire", "Parking", "Power backup"],
    createdMonthsAgo: 11,
    imageCount: 5,
  },
  {
    businessName: "Toast & Tonic Bar",
    slug: `${DEMO_PREFIX}toast-tonic-bar`,
    description:
      "Mobile cocktail bar and mocktail service for rooftop parties and receptions.",
    status: "APPROVED",
    categorySlug: slugifyCategory("Drinks, cocktails, and bar"),
    state: "Lagos",
    lga: "Eti-Osa",
    city: "Victoria Island",
    address: "Adeola Odeku",
    whatsappNumber: "2348011110010",
    email: "bar@toasttonic.demo",
    priceNote: "From ₦180,000",
    minPrice: 180000,
    maxPrice: 1200000,
    services: ["Cocktails", "Mocktails", "Bartenders"],
    createdMonthsAgo: 2,
    imageCount: 3,
  },
  {
    businessName: "Pending Plates Kitchen",
    slug: `${DEMO_PREFIX}pending-plates-kitchen`,
    description: "New catering application awaiting admin review.",
    status: "PENDING",
    categorySlug: slugifyCategory("Catering"),
    state: "Lagos",
    lga: "Mushin",
    city: "Mushin",
    address: "Agege Motor Road",
    whatsappNumber: "2348011110011",
    email: "pending@plates.demo",
    priceNote: "From ₦70,000",
    minPrice: 70000,
    maxPrice: 500000,
    services: ["Buffet"],
    createdMonthsAgo: 0,
    imageCount: 1,
  },
  {
    businessName: "Rejected Decor Draft",
    slug: `${DEMO_PREFIX}rejected-decor-draft`,
    description: "Incomplete listing used as a rejected example for admin training.",
    status: "REJECTED",
    categorySlug: slugifyCategory("Event decoration"),
    state: "Lagos",
    lga: "Shomolu",
    city: "Shomolu",
    address: "Bariga",
    whatsappNumber: "2348011110012",
    email: "rejected@decor.demo",
    priceNote: "TBD",
    minPrice: 50000,
    maxPrice: 200000,
    services: ["Balloons"],
    rejectionReason: "Photos unclear and WhatsApp number could not be verified.",
    createdMonthsAgo: 1,
    imageCount: 0,
  },
  {
    businessName: "Suspended Sound Systems",
    slug: `${DEMO_PREFIX}suspended-sound-systems`,
    description: "Previously approved DJ service currently suspended for policy review.",
    status: "SUSPENDED",
    categorySlug: slugifyCategory("DJ and music"),
    state: "Lagos",
    lga: "Oshodi-Isolo",
    city: "Oshodi",
    address: "Airport Road",
    whatsappNumber: "2348011110013",
    email: "suspended@sound.demo",
    priceNote: "From ₦100,000",
    minPrice: 100000,
    maxPrice: 400000,
    services: ["PA system", "DJ"],
    createdMonthsAgo: 12,
    imageCount: 2,
  },
];

function monthsAgo(months: number) {
  const d = new Date();
  d.setMonth(d.getMonth() - months);
  d.setHours(10, 0, 0, 0);
  return d;
}

export async function seedDemoVendors(prisma: SeedDb) {
  const categories = await prisma.category.findMany({
    select: { id: true, slug: true },
  });
  const categoryBySlug = new Map(categories.map((c) => [c.slug, c.id]));

  const admin = await prisma.adminUser.findFirst({
    where: { role: "SUPER_ADMIN", status: "ACTIVE" },
    select: { id: true },
  });

  const created: Array<{ id: string; slug: string; status: string }> = [];

  for (const demo of DEMO_VENDORS) {
    const categoryId = categoryBySlug.get(demo.categorySlug);
    if (!categoryId) {
      console.warn(`Skipping ${demo.slug}: category ${demo.categorySlug} missing`);
      continue;
    }

    const createdAt = monthsAgo(demo.createdMonthsAgo);
    const approvedAt =
      demo.status === "APPROVED" || demo.status === "SUSPENDED"
        ? new Date(createdAt.getTime() + 2 * 24 * 60 * 60 * 1000)
        : null;

    const data: Prisma.VendorUncheckedCreateInput = {
      businessName: demo.businessName,
      slug: demo.slug,
      description: demo.description,
      status: demo.status,
      rejectionReason: demo.rejectionReason ?? null,
      state: demo.state,
      lga: demo.lga,
      city: demo.city,
      address: demo.address,
      whatsappNumber: demo.whatsappNumber,
      email: demo.email,
      priceNote: demo.priceNote,
      minPrice: demo.minPrice,
      maxPrice: demo.maxPrice,
      services: demo.services,
      instagram: demo.instagram ?? null,
      website: demo.website ?? null,
      categoryId,
      reviewedById:
        demo.status === "PENDING" ? null : (admin?.id ?? null),
      approvedAt,
      emailVerifiedAt: demo.status === "PENDING" ? null : createdAt,
      whatsappVerifiedAt: demo.status === "PENDING" ? null : createdAt,
      createdAt,
      updatedAt: createdAt,
    };

    const vendor = await prisma.vendor.upsert({
      where: { slug: demo.slug },
      update: {
        businessName: data.businessName,
        description: data.description,
        status: data.status,
        rejectionReason: data.rejectionReason,
        state: data.state,
        lga: data.lga,
        city: data.city,
        address: data.address,
        whatsappNumber: data.whatsappNumber,
        email: data.email,
        priceNote: data.priceNote,
        minPrice: data.minPrice,
        maxPrice: data.maxPrice,
        services: data.services,
        instagram: data.instagram,
        website: data.website,
        categoryId: data.categoryId,
        reviewedById: data.reviewedById,
        approvedAt: data.approvedAt,
        emailVerifiedAt: data.emailVerifiedAt,
        whatsappVerifiedAt: data.whatsappVerifiedAt,
      },
      create: data,
      select: { id: true, slug: true, status: true },
    });

    await prisma.vendorImage.deleteMany({ where: { vendorId: vendor.id } });
    if (demo.imageCount > 0) {
      await prisma.vendorImage.createMany({
        data: Array.from({ length: demo.imageCount }, (_, index) => ({
          vendorId: vendor.id,
          storagePath: `https://picsum.photos/seed/${demo.slug}-${index}/900/700`,
          altText: `${demo.businessName} photo ${index + 1}`,
          sortOrder: index,
        })),
      });
    }

    created.push(vendor);
  }

  console.log(`Seeded ${created.length} demo vendors`);
  return created;
}

export function isDemoVendorSlug(slug: string) {
  return slug.startsWith(DEMO_PREFIX);
}
