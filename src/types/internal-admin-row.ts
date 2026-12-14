/**
 * One row in the Internal Users admin table.
 */
export type InternalAdminRow = {
  id: string;
  name: string;
  email: string;
  role: "SUPER_ADMIN" | "ADMIN" | "SUPPORT";
  status: "INVITED" | "ACTIVE" | "DISABLED";
  avatarPath: string | null;
  note: string | null;
};
