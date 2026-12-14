import { z } from "zod";
import { isNigerianState, isValidLga } from "@/utils/nigeria";
import { normalizePhone } from "@/utils/phone";
import {
  ADMIN_INVITE_NOTE_MAX_LENGTH,
  CATEGORY_DESCRIPTION_MAX_LENGTH,
  MIN_PASSWORD_LENGTH,
} from "@/utils/constants";
import { sanitizeHtml, stripHtml } from "@/utils/html";

/* Helpers ------------------------------------------------------------------ */

const emptyToUndefined = (v: unknown) =>
  typeof v === "string" && v.trim() === "" ? undefined : v;

const text = (label: string, max: number) =>
  z
    .string({ error: `${label} is required.` })
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `${label} must be at most ${max} characters.`);

const optionalText = (max: number) =>
  z.preprocess(emptyToUndefined, z.string().trim().max(max, `Must be at most ${max} characters.`).optional());

const optionalEmail = z.preprocess(
  emptyToUndefined,
  z.string().trim().toLowerCase().max(200).pipe(z.email("Enter a valid email address.")).optional(),
);

const optionalUrl = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .trim()
    .max(300)
    .refine((v) => /^https?:\/\/\S+\.\S+$/i.test(v), "Enter a full link starting with http:// or https://")
    .optional(),
);

const priceNumber = z.coerce
  .number({ error: "Enter a whole number." })
  .int("Enter a whole number.")
  .min(0, "Cannot be negative.")
  .max(1_000_000_000, "Too large.");

const optionalPrice = z.preprocess(emptyToUndefined, priceNumber.optional());

const requiredPrice = z.preprocess(
  emptyToUndefined,
  z.coerce
    .number({ error: "Minimum service price is required." })
    .int("Enter a whole number.")
    .min(0, "Cannot be negative.")
    .max(1_000_000_000, "Too large."),
);

const checkbox = z.preprocess(
  (v) => v === true || v === "on" || v === "true" || v === "1",
  z.boolean(),
);

const stateField = text("State", 60).refine(isNigerianState, "Choose a valid state.");

const whatsappField = z
  .string({ error: "WhatsApp number is required." })
  .trim()
  .min(1, "WhatsApp number is required.")
  .transform((v, ctx) => {
    const normalized = normalizePhone(v);
    if (!normalized) {
      ctx.addIssue({
        code: "custom",
        message: "Enter a valid Nigerian number after 234 (10 digits), e.g. 8031234567.",
      });
      return z.NEVER;
    }
    return normalized;
  });

/** Comma- or newline-separated list -> string[] */
const services = z.preprocess(
  (v) =>
    typeof v === "string"
      ? v.split(/[\n,]/).map((s) => s.trim()).filter(Boolean)
      : v ?? [],
  z.array(z.string().max(80, "Each service must be at most 80 characters.")).max(30, "Too many services."),
);

/* Auth --------------------------------------------------------------------- */

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, "Email is required.").pipe(z.email("Enter a valid email address.")),
  password: z.string().min(1, "Password is required."),
});

/* Vendors ------------------------------------------------------------------ */

const vendorCore = {
  businessName: text("Business name", 120),
  description: text("Description", 3000),
  categoryId: text("Category", 60),
  state: stateField,
  lga: text("LGA", 100),
  city: optionalText(100),
  whatsappNumber: whatsappField,
  email: optionalEmail,
};

const richDescription = z
  .string({ error: "Description is required." })
  .transform((v) => sanitizeHtml(v))
  .superRefine((v, ctx) => {
    const plain = stripHtml(v);
    if (!plain) {
      ctx.addIssue({ code: "custom", message: "Description is required." });
      return;
    }
    if (plain.length > 3000) {
      ctx.addIssue({
        code: "custom",
        message: "Description must be at most 3000 characters.",
      });
    }
    if (v.length > 12000) {
      ctx.addIssue({
        code: "custom",
        message: "Description is too long.",
      });
    }
  });

const requiredEmail = z
  .string({ error: "Business email is required." })
  .trim()
  .toLowerCase()
  .min(1, "Business email is required.")
  .pipe(z.email("Enter a valid email address."));

/** Public registration form — step layout fields; email required on this flow. */
export const registrationSchema = z
  .object({
    businessName: text("Business name", 120),
    description: richDescription,
    categoryId: text("Category", 60),
    state: stateField,
    lga: text("LGA", 100),
    city: optionalText(100),
    address: text("Street address", 200),
    whatsappNumber: whatsappField,
    email: requiredEmail,
    contactName: text("Full name", 100),
    minPrice: requiredPrice,
    maxPrice: optionalPrice,
    consent: checkbox.refine(
      (v) => v === true,
      "Please agree to the Terms of Use to continue.",
    ),
  })
  .refine((v) => isValidLga(v.state, v.lga), {
    path: ["lga"],
    message: "Choose a valid LGA for the selected state.",
  })
  .refine(
    (v) => v.maxPrice === undefined || v.minPrice <= v.maxPrice,
    { path: ["maxPrice"], message: "Maximum price must be at least the minimum price." },
  );

/** Admin create/edit form (SDD 7.2). */
export const adminVendorSchema = z
  .object({
    ...vendorCore,
    slug: optionalText(80),
    address: text("Street address", 200),
    priceNote: optionalText(200),
    minPrice: optionalPrice,
    maxPrice: optionalPrice,
    services,
    instagram: optionalText(100),
    website: optionalUrl,
    approveNow: checkbox.optional(),
  })
  .refine((v) => isValidLga(v.state, v.lga), {
    path: ["lga"],
    message: "Choose a valid LGA for the selected state.",
  })
  .refine(
    (v) => v.minPrice === undefined || v.maxPrice === undefined || v.minPrice <= v.maxPrice,
    { path: ["maxPrice"], message: "Maximum price must be at least the minimum price." },
  );

/** Rejection reason is optional — blank means “send a generic rejection email”. */
export const rejectSchema = z.object({
  reason: optionalText(500),
});

/* Ratings ------------------------------------------------------------------ */

export const ratingSchema = z.object({
  vendorId: text("Vendor", 60),
  score: z.coerce
    .number({ error: "Choose a star rating." })
    .int("Choose a star rating.")
    .min(1, "Choose a star rating.")
    .max(5, "Choose a star rating."),
  idToken: z
    .string({ error: "Sign in with Google to submit your review." })
    .trim()
    .min(1, "Sign in with Google to submit your review."),
  comment: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(600, "Comment must be at most 600 characters.").optional(),
  ),
});

export const flagRatingSchema = z.object({
  id: text("Rating", 60),
  flagReason: z.enum(["UNTRUE", "MISLEADING", "SPAM", "OTHER"], {
    error: "Choose a flag reason.",
  }),
});

/* Categories --------------------------------------------------------------- */

export const categorySchema = z.object({
  name: text("Name", 80),
  slug: optionalText(80),
  description: z
    .string()
    .trim()
    .max(
      CATEGORY_DESCRIPTION_MAX_LENGTH,
      `Description must be at most ${CATEGORY_DESCRIPTION_MAX_LENGTH} characters.`,
    )
    .optional(),
  sortOrder: z.preprocess(emptyToUndefined, z.coerce.number().int().min(0).max(100000).optional()),
  isActive: checkbox.optional(),
});

/* Settings ----------------------------------------------------------------- */

export const settingsSchema = z
  .object({
    siteName: text("Site name", 80),
    heroTitle: text("Hero title", 160),
    heroSupportingSentence: z.string().trim().max(300),
    aboutText: z.string().trim().max(8000),
    contactEmail: z.preprocess(
      (v) => (typeof v === "string" ? v.trim() : v),
      z.union([z.literal(""), z.email("Enter a valid email address.")]),
    ),
    contactPhone: z.string().trim().max(40),
    whatsappMessageTemplate: z.string().trim().min(1, "Template is required.").max(500),
  })
  .partial();

/* Admins ------------------------------------------------------------------- */

const password = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`)
  .max(200);

/** Invite a new internal user (Admin or Support only — never Super Admin). */
export const inviteAdminSchema = z.object({
  name: text("Name", 100),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Email is required.")
    .pipe(z.email("Enter a valid email address.")),
  role: z.enum(["ADMIN", "SUPPORT"], { error: "Choose Admin or Support." }),
  note: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .trim()
      .max(
        ADMIN_INVITE_NOTE_MAX_LENGTH,
        `Note must be at most ${ADMIN_INVITE_NOTE_MAX_LENGTH} characters.`,
      )
      .optional(),
  ),
});

export const updateAdminSchema = z.object({
  name: text("Name", 100).optional(),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")).optional(),
  role: z.enum(["ADMIN", "SUPPORT"], { error: "Choose Admin or Support." }).optional(),
  password: z.preprocess(emptyToUndefined, password.optional()),
});

/** Logged-in admin updating their own display name (email is not changeable). */
export const updateOwnProfileSchema = z.object({
  name: text("Name", 100),
});

export const changeOwnPasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required."),
    newPassword: password,
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export const setPasswordFromTokenSchema = z
  .object({
    token: text("Token", 200),
    password: password,
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Email is required.")
    .pipe(z.email("Enter a valid email address.")),
});
