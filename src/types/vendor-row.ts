/**
 * Shape of one vendor row passed from the admin vendors page (Server Component)
 * into the client-side list/grid views.
 *
 * Dates are ISO strings (not Date objects) because they cross the
 * server → client boundary via props/JSON.
 *
 * @property id                  - Vendor cuid
 * @property businessName        - Brand / business name
 * @property description         - Long text (truncated in the table)
 * @property email               - Contact email (also used to derive “Contact Name”)
 * @property state               - Nigerian state
 * @property status              - Raw Prisma status (PENDING, APPROVED, …)
 * @property logoPath            - Public path to logo image, or null
 * @property emailVerifiedAt     - ISO timestamp or null
 * @property whatsappVerifiedAt  - ISO timestamp or null
 * @property whatsappClickCount  - Public WhatsApp CTA clicks
 * @property category            - Nested category name for display
 */
export type VendorRow = {
  id: string;
  businessName: string;
  description: string;
  email: string | null;
  state: string;
  status: string;
  logoPath: string | null;
  emailVerifiedAt: string | null;
  whatsappVerifiedAt: string | null;
  whatsappClickCount: number;
  category: { name: string };
};
