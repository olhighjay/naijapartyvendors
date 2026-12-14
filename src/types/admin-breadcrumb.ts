/**
 * One step in the admin header breadcrumb trail.
 *
 * @property label - Visible text for this step
 * @property href  - Link target for ancestors; omit on the current page
 */
export type AdminBreadcrumbItem = {
  label: string;
  href?: string;
};

/**
 * Header “Add New” that opens a modal instead of navigating.
 */
export type AdminPageHeaderAddAction = "invite-internal-user";

/**
 * Resolved header metadata for the current admin route.
 *
 * @property title        - Current page title (also the last breadcrumb label)
 * @property breadcrumbs  - Full trail from a top-level section to the current page
 * @property addHref      - Optional primary “Add” action URL
 * @property addAction    - Optional primary “Add” that opens a modal
 * @property addLabel     - Optional label for the Add button
 */
export type AdminPageHeaderMeta = {
  title: string;
  breadcrumbs: AdminBreadcrumbItem[];
  addHref?: string;
  addAction?: AdminPageHeaderAddAction;
  addLabel?: string;
};
