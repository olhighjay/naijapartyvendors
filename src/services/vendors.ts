import { Prisma, type VendorStatus } from "@/generated/prisma/client";
import { prisma } from "@/services/db";
import {
  sendVendorApprovalEmail,
  sendVendorRejectionEmail,
} from "@/services/vendor-decision-mail";
import { DomainError } from "@/utils/errors";
import { MAX_VENDOR_IMAGES, MAX_VENDOR_VIDEOS } from "@/utils/media";
import { haversineKm, parseLatLng } from "@/utils/geo";
import { isNigerianState, isValidLga } from "@/utils/nigeria";
import { resolveVendorCoordinates } from "@/utils/nigeria-centroids";
import { resolveNigerianStateFromCoordinates } from "@/services/geo-state";
import { normalizePhone } from "@/utils/phone";
import {
  normalizePriceBounds,
  type PriceRangeBounds,
  type VendorSearchParams,
} from "@/utils/search";
import { ensureUniqueSlug, slugify } from "@/utils/slug";
import type { VendorProcessStatus } from "@/utils/vendor-status";

/* -------------------------------------------------------------------------- */
/* Public selects — never expose email, rejectionReason, reviewer, or the raw  */
/* WhatsApp number (SDD §12). The number is resolved server-side by the        */
/* whatsapp action.                                                            */
/* -------------------------------------------------------------------------- */

const publicCardSelect = {
  id: true,
  slug: true,
  businessName: true,
  description: true,
  state: true,
  lga: true,
  city: true,
  priceNote: true,
  minPrice: true,
  maxPrice: true,
  logoPath: true,
  services: true,
  ratingAverage: true,
  ratingCount: true,
  viewCount: true,
  approvedAt: true,
  category: { select: { id: true, name: true, slug: true } },
  images: {
    orderBy: { sortOrder: "asc" as const },
    take: 1,
    select: { id: true, storagePath: true, altText: true },
  },
} satisfies Prisma.VendorSelect;

const publicDetailSelect = {
  id: true,
  slug: true,
  businessName: true,
  description: true,
  /** Used for link-preview metadata; not shown on the public shop UI. */
  email: true,
  state: true,
  lga: true,
  city: true,
  address: true,
  priceNote: true,
  minPrice: true,
  maxPrice: true,
  logoPath: true,
  services: true,
  instagram: true,
  website: true,
  ratingAverage: true,
  ratingCount: true,
  viewCount: true,
  approvedAt: true,
  category: { select: { id: true, name: true, slug: true } },
  images: {
    orderBy: { sortOrder: "asc" as const },
    select: { id: true, storagePath: true, altText: true, sortOrder: true },
  },
  videos: {
    orderBy: { sortOrder: "asc" as const },
    select: { id: true, storagePath: true, durationSeconds: true, sortOrder: true },
  },
  ratings: {
    where: { status: { in: ["PUBLISHED", "FLAGGED"] } },
    orderBy: { createdAt: "desc" as const },
    select: {
      id: true,
      score: true,
      comment: true,
      status: true,
      flagReason: true,
      createdAt: true,
      reviewer: { select: { name: true } },
    },
  },
} satisfies Prisma.VendorSelect;

export type PublicVendorCard = Prisma.VendorGetPayload<{
  select: typeof publicCardSelect;
}>;
export type PublicVendorDetail = Prisma.VendorGetPayload<{
  select: typeof publicDetailSelect;
}>;

const adminInclude = {
  category: { select: { id: true, name: true, slug: true, isActive: true } },
  images: { orderBy: { sortOrder: "asc" } },
  videos: { orderBy: { sortOrder: "asc" } },
  reviewedBy: { select: { id: true, name: true } },
  // Visible customer reviews for the admin shop-style view
  ratings: {
    where: { status: { in: ["PUBLISHED", "FLAGGED"] } },
    orderBy: { createdAt: "desc" as const },
    select: {
      id: true,
      score: true,
      comment: true,
      status: true,
      flagReason: true,
      createdAt: true,
      reviewer: { select: { name: true } },
    },
  },
} satisfies Prisma.VendorInclude;

export type AdminVendor = Prisma.VendorGetPayload<{ include: typeof adminInclude }>;

/* -------------------------------------------------------------------------- */
/* Public queries                                                              */
/* -------------------------------------------------------------------------- */

export type PublicVendorSearch = VendorSearchParams & {
  page?: number;
  pageSize?: number;
};

export type Paginated<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

function clampPage(page?: number) {
  return Number.isFinite(page) && page! >= 1 ? Math.floor(page!) : 1;
}
function clampPageSize(size: number | undefined, fallback: number) {
  if (!Number.isFinite(size) || size! < 1) return fallback;
  return Math.min(Math.floor(size!), 100);
}

/** SDD 7.3/7.4 — approved vendors in active categories, filters combine. */
export type PublicVendorSearchNear = { lat: number; lng: number };

export async function searchPublicVendors(
  params: PublicVendorSearch & { near?: PublicVendorSearchNear } = {},
): Promise<Paginated<PublicVendorCard>> {
  const {
    keyword,
    categorySlug,
    state,
    city,
    sort = "newest",
    near,
    minPrice,
    maxPrice,
  } = params;
  const page = clampPage(params.page);
  const pageSize = clampPageSize(params.pageSize, 12);
  const nearMode = Boolean(near && Number.isFinite(near.lat) && Number.isFinite(near.lng));

  const and: Prisma.VendorWhereInput[] = [];
  const kw = keyword?.trim();
  if (kw) {
    and.push({
      OR: [
        { businessName: { contains: kw, mode: "insensitive" } },
        { description: { contains: kw, mode: "insensitive" } },
      ],
    });
  }
  if (!nearMode) {
    if (state?.trim()) and.push({ state: { equals: state.trim(), mode: "insensitive" } });
    if (city?.trim()) {
      const locality = city.trim();
      and.push({
        OR: [
          { city: { contains: locality, mode: "insensitive" } },
          { lga: { contains: locality, mode: "insensitive" } },
        ],
      });
    }
  } else if (near) {
    const userState = await resolveNigerianStateFromCoordinates(near.lat, near.lng);
    if (!userState) {
      return {
        items: [],
        total: 0,
        page,
        pageSize,
        totalPages: 1,
      };
    }
    and.push({ state: { equals: userState, mode: "insensitive" } });
    and.push({ latitude: { not: null }, longitude: { not: null } });
  }

  const priceFilter: { gte?: number; lte?: number } = {};
  if (typeof minPrice === "number" && Number.isFinite(minPrice)) {
    priceFilter.gte = Math.round(minPrice);
  }
  if (typeof maxPrice === "number" && Number.isFinite(maxPrice)) {
    priceFilter.lte = Math.round(maxPrice);
  }
  if (priceFilter.gte != null || priceFilter.lte != null) {
    and.push({ minPrice: priceFilter });
  }

  const where: Prisma.VendorWhereInput = {
    status: "APPROVED",
    category: {
      isActive: true,
      ...(categorySlug?.trim() ? { slug: categorySlug.trim() } : {}),
    },
    AND: and,
  };

  if (nearMode && near) {
    const origin = { latitude: near.lat, longitude: near.lng };
    const candidates = await prisma.vendor.findMany({
      where,
      select: { ...publicCardSelect, latitude: true, longitude: true },
    });
    const ranked = candidates
      .map((vendor) => ({
        vendor,
        distanceKm: haversineKm(origin, {
          latitude: vendor.latitude as number,
          longitude: vendor.longitude as number,
        }),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm || a.vendor.id.localeCompare(b.vendor.id));

    const total = ranked.length;
    const pageItems = ranked
      .slice((page - 1) * pageSize, page * pageSize)
      .map(({ vendor }) => {
        const { latitude: _lat, longitude: _lng, ...card } = vendor;
        return card;
      });

    return {
      items: pageItems,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  const orderBy: Prisma.VendorOrderByWithRelationInput[] =
    sort === "highest_rated"
      ? [{ ratingAverage: "desc" }, { ratingCount: "desc" }, { approvedAt: "desc" }]
      : sort === "most_viewed"
        ? [{ viewCount: "desc" }, { approvedAt: "desc" }]
        : [{ approvedAt: "desc" }, { createdAt: "desc" }];

  // Promise.all (not $transaction): adapter-pg runs includes concurrently on a
  // single tx client and triggers pg's "already executing a query" deprecation.
  const [total, items] = await Promise.all([
    prisma.vendor.count({ where }),
    prisma.vendor.findMany({
      where,
      orderBy: [...orderBy, { id: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: publicCardSelect,
    }),
  ]);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

/**
 * Approved vendors only, else null. A vendor in a retired category is still
 * reachable by its profile address (SDD 7.8).
 */
export async function getPublicVendorBySlug(
  slug: string,
): Promise<PublicVendorDetail | null> {
  return prisma.vendor.findFirst({
    where: { slug, status: "APPROVED" },
    select: publicDetailSelect,
  });
}

/** Lowest/highest starting prices among approved public vendors. */
export async function getPublicMinPriceBounds(): Promise<PriceRangeBounds> {
  const result = await prisma.vendor.aggregate({
    where: {
      status: "APPROVED",
      minPrice: { not: null },
      category: { isActive: true },
    },
    _min: { minPrice: true },
    _max: { minPrice: true },
  });
  return normalizePriceBounds(result._min.minPrice, result._max.minPrice);
}

/** Slugs + timestamps for the public sitemap. */
export async function listApprovedVendorsForSitemap() {
  return prisma.vendor.findMany({
    where: { status: "APPROVED" },
    select: { slug: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
  });
}

/** Recently approved vendors for the home page. */
export async function listRecentlyApproved(limit = 6) {
  return prisma.vendor.findMany({
    where: { status: "APPROVED", category: { isActive: true } },
    orderBy: [{ approvedAt: "desc" }, { id: "asc" }],
    take: limit,
    select: publicCardSelect,
  });
}

/* -------------------------------------------------------------------------- */
/* Admin queries                                                               */
/* -------------------------------------------------------------------------- */

/**
 * Map a URL/filter status value to a Prisma `where` clause.
 *
 * Accepts both the new process stages (`pending_email`, `active`, …)
 * and legacy raw enum values (`PENDING`, `APPROVED`, …) for old links.
 *
 * @param process - Query string from `?status=`
 * @returns Prisma filter fragment, or undefined for “All statuses”
 */
function processStatusWhere(
  process?: VendorProcessStatus | VendorStatus | string,
): Prisma.VendorWhereInput | undefined {
  if (!process?.trim()) return undefined;
  switch (process) {
    case "pending_email":
      // PENDING and email not verified yet
      return { status: "PENDING", emailVerifiedAt: null };
    case "pending_whatsapp":
      // Legacy filter: WhatsApp verification removed — same as pending review
      return {
        status: "PENDING",
        emailVerifiedAt: { not: null },
      };
    case "pending_review":
      // Email verified; waiting on admin
      return {
        status: "PENDING",
        emailVerifiedAt: { not: null },
      };
    case "active":
    case "APPROVED":
      return { status: "APPROVED" };
    case "inactive":
      return { status: { in: ["REJECTED", "SUSPENDED"] } };
    // Legacy exact enum filters (e.g. dashboard “Pending” card used to use PENDING)
    case "PENDING":
      return { status: "PENDING" };
    case "REJECTED":
      return { status: "REJECTED" };
    case "SUSPENDED":
      return { status: "SUSPENDED" };
    default:
      return undefined;
  }
}

/**
 * Filters accepted by the admin vendors list page.
 * @property status       - Process stage or legacy VendorStatus
 * @property categoryId   - Exact category cuid
 * @property categorySlug - Alternate category filter by slug
 * @property state        - Nigerian state name (exact, case-insensitive)
 * @property search       - Free-text search across several fields
 * @property page         - 1-based page number
 * @property pageSize     - Rows per page (clamped server-side)
 */
export type AdminVendorFilters = {
  /** Process stage or legacy VendorStatus value. */
  status?: VendorProcessStatus | VendorStatus | string;
  categoryId?: string;
  categorySlug?: string;
  state?: string;
  search?: string;
  page?: number;
  pageSize?: number;
};

/**
 * Paginated admin vendor list with combined filters.
 * Search matches business name, email, description, state, city, LGA, or category name.
 *
 * @param filters - See AdminVendorFilters
 * @returns items + total + page metadata
 */
export async function listAdminVendors(
  filters: AdminVendorFilters = {},
): Promise<Paginated<AdminVendor>> {
  const page = clampPage(filters.page);
  const pageSize = clampPageSize(filters.pageSize, 10);

  const search = filters.search?.trim();
  // Build Prisma where by spreading only the filters that were provided
  const where: Prisma.VendorWhereInput = {
    ...processStatusWhere(filters.status),
    ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
    ...(filters.categorySlug ? { category: { slug: filters.categorySlug } } : {}),
    ...(filters.state?.trim()
      ? { state: { equals: filters.state.trim(), mode: "insensitive" } }
      : {}),
    ...(search
      ? {
          // Any of these fields containing the search string (case-insensitive)
          OR: [
            { businessName: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
            { description: { contains: search, mode: "insensitive" } },
            { state: { contains: search, mode: "insensitive" } },
            { city: { contains: search, mode: "insensitive" } },
            { lga: { contains: search, mode: "insensitive" } },
            { category: { name: { contains: search, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  // Run count + page fetch in one transaction so totals stay consistent
  // Promise.all (not $transaction): avoids concurrent queries on one pg Client
  // inside adapter-pg transactions (pg@8 deprecation / hard error in pg@9).
  const [total, items] = await Promise.all([
    prisma.vendor.count({ where }),
    prisma.vendor.findMany({
      where,
      include: adminInclude, // category, images, reviewedBy
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * pageSize, // offset for pagination
      take: pageSize, // limit
    }),
  ]);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

/**
 * Load one vendor for the admin detail/edit page (with relations).
 * @param id - Vendor cuid
 */
export async function getVendorById(id: string): Promise<AdminVendor | null> {
  return prisma.vendor.findUnique({ where: { id }, include: adminInclude });
}

/* -------------------------------------------------------------------------- */
/* Create / update                                                             */
/* -------------------------------------------------------------------------- */

export type VendorInput = {
  businessName: string;
  description: string;
  categoryId: string;
  state: string;
  lga: string;
  city?: string | null;
  whatsappNumber: string;
  slug?: string;
  email?: string | null;
  address: string;
  /** From address suggestion pick; otherwise LGA centroid is used. */
  latitude?: number | null;
  longitude?: number | null;
  priceNote?: string | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  services?: string[];
  instagram?: string | null;
  website?: string | null;
};

const blankToNull = (v: string | null | undefined) => {
  const t = v?.trim();
  return t ? t : null;
};

function requireText(value: string | undefined, label: string, field: string) {
  const t = value?.trim();
  if (!t) throw new DomainError(`${label} is required.`, field);
  return t;
}

function checkPrices(min?: number | null, max?: number | null) {
  if (min != null && max != null && min > max) {
    throw new DomainError("Minimum price cannot exceed maximum price.", "maxPrice");
  }
}

function checkState(state: string) {
  if (!isNigerianState(state)) {
    throw new DomainError("Choose a valid state.", "state");
  }
}

function checkLga(state: string, lga: string) {
  if (!isValidLga(state, lga)) {
    throw new DomainError("Choose a valid LGA for the selected state.", "lga");
  }
}

function checkPhone(raw: string) {
  const phone = normalizePhone(raw);
  if (!phone) {
    throw new DomainError(
      "Enter a valid Nigerian WhatsApp number, e.g. 0803 123 4567.",
      "whatsappNumber",
    );
  }
  return phone;
}

async function slugExists(slug: string, exceptId?: string) {
  const hit = await prisma.vendor.findUnique({ where: { slug }, select: { id: true } });
  return !!hit && hit.id !== exceptId;
}

/** Slug from business name; appends the city, then a counter, on clashes. */
export async function generateUniqueVendorSlug(
  businessName: string,
  city?: string,
  exceptId?: string,
) {
  return ensureUniqueSlug(businessName, (s) => slugExists(s, exceptId), city);
}

export type CreateVendorOptions = {
  /** "registration" = public form; "admin" = created by an administrator */
  source: "registration" | "admin";
  adminId?: string;
  /** admin path only: create and approve in the same sitting (SDD 7.1) */
  approve?: boolean;
};

export async function createVendor(input: VendorInput, options: CreateVendorOptions) {
  const businessName = requireText(input.businessName, "Business name", "businessName");
  const description = requireText(input.description, "Description", "description");
  const state = requireText(input.state, "State", "state");
  checkState(state);
  const lga = requireText(input.lga, "LGA", "lga");
  checkLga(state, lga);
  const city = input.city?.trim() ?? "";
  const address = requireText(input.address, "Street address", "address");
  const whatsappNumber = checkPhone(input.whatsappNumber);
  checkPrices(input.minPrice, input.maxPrice);

  const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
  if (!category) throw new DomainError("Choose a category.", "categoryId");
  if (options.source === "registration" && !category.isActive) {
    throw new DomainError("That category is no longer available.", "categoryId");
  }

  let slug: string;
  if (options.source === "admin" && input.slug?.trim()) {
    slug = slugify(input.slug);
    if (!slug) throw new DomainError("Enter a valid slug.", "slug");
    if (await slugExists(slug)) {
      throw new DomainError("That address is already used by another vendor.", "slug");
    }
  } else {
    slug = await generateUniqueVendorSlug(businessName, city || lga);
  }

  const approveNow = options.source === "admin" && options.approve === true;
  // Admin-entered contacts are trusted; public registrations must verify email.
  const verifiedAt = options.source === "admin" ? new Date() : null;
  const coords = resolveVendorCoordinates({
    state,
    lga,
    latitude: input.latitude,
    longitude: input.longitude,
  });

  try {
    return await prisma.vendor.create({
      data: {
        businessName,
        slug,
        description,
        categoryId: category.id,
        state,
        lga,
        city,
        whatsappNumber,
        email: blankToNull(input.email),
        address,
        latitude: coords?.latitude ?? null,
        longitude: coords?.longitude ?? null,
        priceNote: blankToNull(input.priceNote),
        minPrice: input.minPrice ?? null,
        maxPrice: input.maxPrice ?? null,
        services: (input.services ?? []).map((s) => s.trim()).filter(Boolean),
        instagram: blankToNull(input.instagram),
        website: blankToNull(input.website),
        emailVerifiedAt: verifiedAt,
        whatsappVerifiedAt: verifiedAt,
        status: approveNow ? "APPROVED" : "PENDING",
        approvedAt: approveNow ? new Date() : null,
        reviewedById: approveNow ? (options.adminId ?? null) : null,
      },
      include: adminInclude,
    });
  } catch (err) {
    // Race on the unique slug between the check and the insert.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new DomainError("That address is already used by another vendor.", "slug");
    }
    throw err;
  }
}

export async function updateVendor(id: string, input: Partial<VendorInput>) {
  const existing = await prisma.vendor.findUnique({ where: { id } });
  if (!existing) throw new DomainError("Vendor not found.");

  const data: Prisma.VendorUncheckedUpdateInput = {};

  if (input.businessName !== undefined) {
    data.businessName = requireText(input.businessName, "Business name", "businessName");
  }
  if (input.description !== undefined) {
    data.description = requireText(input.description, "Description", "description");
  }
  if (input.city !== undefined) data.city = input.city?.trim() ?? "";
  if (input.state !== undefined || input.lga !== undefined) {
    const state = requireText(
      input.state !== undefined ? input.state : existing.state,
      "State",
      "state",
    );
    checkState(state);
    const lga = requireText(
      input.lga !== undefined ? input.lga : existing.lga,
      "LGA",
      "lga",
    );
    checkLga(state, lga);
    if (input.state !== undefined) data.state = state;
    if (input.lga !== undefined) data.lga = lga;
  }
  if (input.whatsappNumber !== undefined) data.whatsappNumber = checkPhone(input.whatsappNumber);
  if (input.categoryId !== undefined && input.categoryId !== existing.categoryId) {
    const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
    if (!category) throw new DomainError("Choose a category.", "categoryId");
    data.categoryId = category.id;
  }
  if (input.slug !== undefined && input.slug.trim()) {
    const slug = slugify(input.slug);
    if (!slug) throw new DomainError("Enter a valid slug.", "slug");
    if (slug !== existing.slug) {
      // SDD 7.2: stable once approved so shared links keep working.
      if (existing.approvedAt) {
        throw new DomainError(
          "The address cannot change after a listing has been approved.",
          "slug",
        );
      }
      if (await slugExists(slug, id)) {
        throw new DomainError("That address is already used by another vendor.", "slug");
      }
      data.slug = slug;
    }
  }

  if ("email" in input) data.email = blankToNull(input.email);
  if (input.address !== undefined) {
    data.address = requireText(input.address, "Street address", "address");
  }
  if ("priceNote" in input) data.priceNote = blankToNull(input.priceNote);
  if ("instagram" in input) data.instagram = blankToNull(input.instagram);
  if ("website" in input) data.website = blankToNull(input.website);
  if ("minPrice" in input) data.minPrice = input.minPrice ?? null;
  if ("maxPrice" in input) data.maxPrice = input.maxPrice ?? null;
  if (input.services !== undefined) {
    data.services = input.services.map((s) => s.trim()).filter(Boolean);
  }

  checkPrices(
    "minPrice" in input ? input.minPrice : existing.minPrice,
    "maxPrice" in input ? input.maxPrice : existing.maxPrice,
  );

  const locationTouched =
    input.state !== undefined ||
    input.lga !== undefined ||
    input.address !== undefined ||
    input.latitude !== undefined ||
    input.longitude !== undefined;
  if (locationTouched) {
    const nextState =
      typeof data.state === "string" ? data.state : (input.state ?? existing.state);
    const nextLga = typeof data.lga === "string" ? data.lga : (input.lga ?? existing.lga);
    const picked = parseLatLng(input.latitude, input.longitude);
    const coords = resolveVendorCoordinates({
      state: nextState,
      lga: nextLga,
      latitude: picked?.latitude ?? null,
      longitude: picked?.longitude ?? null,
    });
    data.latitude = coords?.latitude ?? null;
    data.longitude = coords?.longitude ?? null;
  }

  try {
    return await prisma.vendor.update({ where: { id }, data, include: adminInclude });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new DomainError("That address is already used by another vendor.", "slug");
    }
    throw err;
  }
}

/* -------------------------------------------------------------------------- */
/* Lifecycle (SDD §6)                                                          */
/*   Pending   -> Approved | Rejected                                          */
/*   Rejected  -> Pending  | Approved                                          */
/*   Approved  -> Suspended | Rejected                                         */
/*   Suspended -> Approved                                                     */
/* -------------------------------------------------------------------------- */

const STATUS_LABEL: Record<VendorStatus, string> = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
  SUSPENDED: "suspended",
};

async function transition(
  id: string,
  from: VendorStatus[],
  action: string,
  data: Prisma.VendorUncheckedUpdateManyInput,
) {
  // Conditional update guards against concurrent status changes.
  const res = await prisma.vendor.updateMany({
    where: { id, status: { in: from } },
    data,
  });
  if (res.count === 0) {
    const current = await prisma.vendor.findUnique({ where: { id }, select: { status: true } });
    if (!current) throw new DomainError("Vendor not found.");
    throw new DomainError(
      `A ${STATUS_LABEL[current.status]} vendor cannot be ${action}.`,
    );
  }
  return (await getVendorById(id))!;
}

/** SDD 7.2: required before a listing can go live. */
export function missingForApproval(v: {
  businessName: string;
  description: string;
  categoryId: string | null;
  state: string;
  lga: string;
  address: string | null;
  whatsappNumber: string;
  slug: string;
  emailVerifiedAt?: Date | null;
}) {
  const missing: string[] = [];
  if (!v.businessName?.trim()) missing.push("businessName");
  if (!v.description?.trim()) missing.push("description");
  if (!v.categoryId) missing.push("categoryId");
  if (!v.state?.trim()) missing.push("state");
  if (!v.lga?.trim()) missing.push("lga");
  if (!v.address?.trim()) missing.push("address");
  if (!v.whatsappNumber?.trim()) missing.push("whatsappNumber");
  if (!v.slug?.trim()) missing.push("slug");
  if (!v.emailVerifiedAt) missing.push("email verification");
  return missing;
}

export async function approveVendor(id: string, adminId: string) {
  const vendor = await prisma.vendor.findUnique({ where: { id } });
  if (!vendor) throw new DomainError("Vendor not found.");
  const missing = missingForApproval(vendor);
  if (missing.length > 0) {
    throw new DomainError(
      `Complete these fields before approving: ${missing.join(", ")}.`,
      missing[0],
    );
  }
  const approved = await transition(id, ["PENDING", "REJECTED"], "approved", {
    status: "APPROVED",
    approvedAt: new Date(),
    rejectionReason: null,
    reviewedById: adminId,
  });

  // Best-effort notice — status change must not roll back if mail fails
  const mailResult = await sendVendorApprovalEmail(approved);
  if (!mailResult.ok) {
    console.error("[approveVendor] approval email failed:", mailResult.error);
  }

  return approved;
}

/**
 * Reject a pending (or live) listing.
 * @param reason - Optional note included in the rejection email and stored on the vendor
 */
export async function rejectVendor(
  id: string,
  reason: string | null | undefined,
  adminId: string,
) {
  const trimmed = reason?.trim() || null;
  const rejected = await transition(id, ["PENDING", "APPROVED"], "rejected", {
    status: "REJECTED",
    rejectionReason: trimmed,
    reviewedById: adminId,
  });

  // Best-effort notice — status change must not roll back if mail fails
  const mailResult = await sendVendorRejectionEmail(rejected, trimmed);
  if (!mailResult.ok) {
    console.error("[rejectVendor] rejection email failed:", mailResult.error);
  }

  return rejected;
}

/** Rejected -> Pending: send it back for another look. */
export async function reopenVendor(id: string, adminId: string) {
  return transition(id, ["REJECTED"], "sent back to pending", {
    status: "PENDING",
    reviewedById: adminId,
  });
}

export async function suspendVendor(id: string, adminId: string) {
  return transition(id, ["APPROVED"], "suspended", {
    status: "SUSPENDED",
    reviewedById: adminId,
  });
}

export async function restoreVendor(id: string, adminId: string) {
  const vendor = await prisma.vendor.findUnique({ where: { id }, select: { approvedAt: true } });
  return transition(id, ["SUSPENDED"], "restored", {
    status: "APPROVED",
    approvedAt: vendor?.approvedAt ?? new Date(),
    reviewedById: adminId,
  });
}

/**
 * Permanently delete a vendor (SDD §6: explicit action). Children cascade in
 * the database. Returns the stored image paths so the caller can remove files.
 */
export async function deleteVendor(id: string) {
  const vendor = await prisma.vendor.findUnique({
    where: { id },
    select: { id: true, businessName: true, images: { select: { storagePath: true } } },
  });
  if (!vendor) throw new DomainError("Vendor not found.");
  await prisma.vendor.delete({ where: { id } });
  return {
    id: vendor.id,
    businessName: vendor.businessName,
    storagePaths: vendor.images.map((i) => i.storagePath),
  };
}

/* -------------------------------------------------------------------------- */
/* Photos (DB side; files are written by src/services/uploads.ts)              */
/* -------------------------------------------------------------------------- */

/** Set or clear the business logo path (file write/delete handled by caller). */
export async function setVendorLogo(vendorId: string, logoPath: string | null) {
  const vendor = await prisma.vendor.findUnique({
    where: { id: vendorId },
    select: { id: true, logoPath: true },
  });
  if (!vendor) throw new DomainError("Vendor not found.");
  return prisma.vendor.update({
    where: { id: vendorId },
    data: { logoPath },
    select: { id: true, logoPath: true },
  });
}

export async function addVendorImages(
  vendorId: string,
  images: { storagePath: string; altText?: string }[],
) {
  const vendor = await prisma.vendor.findUnique({
    where: { id: vendorId },
    select: { businessName: true, _count: { select: { images: true } } },
  });
  if (!vendor) throw new DomainError("Vendor not found.");
  if (vendor._count.images + images.length > MAX_VENDOR_IMAGES) {
    throw new DomainError(`A vendor can have at most ${MAX_VENDOR_IMAGES} photos.`, "photos");
  }
  const last = await prisma.vendorImage.aggregate({
    where: { vendorId },
    _max: { sortOrder: true },
  });
  const start = (last._max.sortOrder ?? -1) + 1;

  await prisma.vendorImage.createMany({
    data: images.map((img, i) => ({
      vendorId,
      storagePath: img.storagePath,
      altText: img.altText?.trim() || vendor.businessName,
      sortOrder: start + i,
    })),
  });
  return prisma.vendorImage.findMany({ where: { vendorId }, orderBy: { sortOrder: "asc" } });
}

export async function addVendorVideos(
  vendorId: string,
  videos: { storagePath: string; durationSeconds: number }[],
) {
  const vendor = await prisma.vendor.findUnique({
    where: { id: vendorId },
    select: { id: true, _count: { select: { videos: true } } },
  });
  if (!vendor) throw new DomainError("Vendor not found.");
  if (vendor._count.videos + videos.length > MAX_VENDOR_VIDEOS) {
    throw new DomainError(`A vendor can have at most ${MAX_VENDOR_VIDEOS} videos.`, "videos");
  }
  const last = await prisma.vendorVideo.aggregate({
    where: { vendorId },
    _max: { sortOrder: true },
  });
  const start = (last._max.sortOrder ?? -1) + 1;

  await prisma.vendorVideo.createMany({
    data: videos.map((video, i) => ({
      vendorId,
      storagePath: video.storagePath,
      durationSeconds: video.durationSeconds,
      sortOrder: start + i,
    })),
  });
  return prisma.vendorVideo.findMany({ where: { vendorId }, orderBy: { sortOrder: "asc" } });
}

/** Removes the DB row and closes the gap in sort order. Returns the row. */
export async function removeVendorVideo(videoId: string) {
  const video = await prisma.vendorVideo.findUnique({ where: { id: videoId } });
  if (!video) throw new DomainError("Video not found.");

  await prisma.$transaction(async (tx) => {
    await tx.vendorVideo.delete({ where: { id: videoId } });
    const rest = await tx.vendorVideo.findMany({
      where: { vendorId: video.vendorId },
      orderBy: { sortOrder: "asc" },
      select: { id: true },
    });
    for (const [index, { id }] of rest.entries()) {
      await tx.vendorVideo.update({ where: { id }, data: { sortOrder: index } });
    }
  });
  return video;
}

/** Replace the stored file path for an existing gallery image. */
export async function replaceVendorImagePath(imageId: string, storagePath: string) {
  const image = await prisma.vendorImage.findUnique({ where: { id: imageId } });
  if (!image) throw new DomainError("Photo not found.");
  return prisma.vendorImage.update({
    where: { id: imageId },
    data: { storagePath },
  });
}

/** Removes the DB row and closes the gap in sort order. Returns the row. */
export async function removeVendorImage(imageId: string) {
  const image = await prisma.vendorImage.findUnique({ where: { id: imageId } });
  if (!image) throw new DomainError("Photo not found.");

  await prisma.$transaction(async (tx) => {
    await tx.vendorImage.delete({ where: { id: imageId } });
    const rest = await tx.vendorImage.findMany({
      where: { vendorId: image.vendorId },
      orderBy: { sortOrder: "asc" },
      select: { id: true },
    });
    for (const [index, { id }] of rest.entries()) {
      await tx.vendorImage.update({ where: { id }, data: { sortOrder: index } });
    }
  });
  return image;
}

/** First image in the new order becomes the card photo. */
export async function reorderVendorImages(vendorId: string, orderedIds: string[]) {
  const current = await prisma.vendorImage.findMany({
    where: { vendorId },
    select: { id: true },
  });
  const same =
    current.length === orderedIds.length &&
    new Set(orderedIds).size === orderedIds.length &&
    current.every((c) => orderedIds.includes(c.id));
  if (!same) throw new DomainError("The photo list is out of date. Refresh and try again.");

  await prisma.$transaction(
    orderedIds.map((id, index) =>
      prisma.vendorImage.update({ where: { id }, data: { sortOrder: index } }),
    ),
  );
  return prisma.vendorImage.findMany({ where: { vendorId }, orderBy: { sortOrder: "asc" } });
}

export async function updateVendorImageAlt(imageId: string, altText: string) {
  return prisma.vendorImage.update({ where: { id: imageId }, data: { altText: altText.trim() } });
}
