/**
 * Header “Add New” that opens a modal instead of navigating.
 */
export type AdminPageHeaderAddAction = "invite-internal-user";

/**
 * Resolved header metadata for the current admin route.
 *
 * @property addHref      - Optional primary “Add” action URL
 * @property addAction    - Optional primary “Add” that opens a modal
 * @property addLabel     - Optional label for the Add button
 */
export type AdminPageHeaderMeta = {
  addHref?: string;
  addAction?: AdminPageHeaderAddAction;
  addLabel?: string;
};
