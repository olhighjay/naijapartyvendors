/**
 * Types for the admin-facing vendor “process” pipeline
 * (verification → review → live / inactive).
 *
 * These are display/filter stages derived from Vendor.status + verification timestamps,
 * not separate columns in the database.
 */

/**
 * Process stage shown in the vendors table badge and status filter.
 *
 * Flow for a new registration:
 * 1. pending_email      — waiting for email link click
 * 2. pending_whatsapp   — email done; waiting for WhatsApp link click
 * 3. pending_review     — both verified; waiting for admin approve/reject
 * 4. active             — Vendor.status === APPROVED
 * 5. inactive           — REJECTED or SUSPENDED
 */
export type VendorProcessStatus =
  | "pending_email"
  | "pending_whatsapp"
  | "pending_review"
  | "active"
  | "inactive";

/**
 * Minimum vendor fields needed to compute the process stage.
 *
 * @property status              - Prisma VendorStatus enum string (PENDING, APPROVED, …)
 * @property emailVerifiedAt     - When email was verified; null/undefined = not yet
 * @property whatsappVerifiedAt  - When WhatsApp was verified; null/undefined = not yet
 */
export type VendorStatusFields = {
  status: string;
  emailVerifiedAt?: Date | string | null;
  whatsappVerifiedAt?: Date | string | null;
};
