/**
 * Types for the admin-facing vendor “process” pipeline
 * (verification → review → live / inactive).
 *
 * These are display/filter stages derived from Vendor.status + emailVerifiedAt,
 * not separate columns in the database.
 */

/**
 * Process stage shown in the vendors table badge and status filter.
 *
 * Flow for a new registration:
 * 1. pending_email      — waiting for email link click
 * 2. pending_review     — email verified; waiting for admin approve/reject
 * 3. active             — Vendor.status === APPROVED
 * 4. inactive           — REJECTED or SUSPENDED
 */
export type VendorProcessStatus =
  | "pending_email"
  | "pending_review"
  | "active"
  | "inactive";

/**
 * Minimum vendor fields needed to compute the process stage.
 *
 * @property status              - Prisma VendorStatus enum string (PENDING, APPROVED, …)
 * @property emailVerifiedAt     - When email was verified; null/undefined = not yet
 */
export type VendorStatusFields = {
  status: string;
  emailVerifiedAt?: Date | string | null;
  /** @deprecated Unused; kept optional for older call sites / DTOs */
  whatsappVerifiedAt?: Date | string | null;
};
