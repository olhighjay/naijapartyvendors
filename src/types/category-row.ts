/**
 * One category row for the admin categories table (server → client props).
 *
 * @property id          - Category cuid
 * @property name        - Display name
 * @property slug        - URL slug
 * @property description - Short blurb (max 150 chars)
 * @property isActive    - false = deactivated / retired
 * @property brandNumber - Attached vendor count (any status)
 */
export type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string;
  isActive: boolean;
  brandNumber: number;
};
