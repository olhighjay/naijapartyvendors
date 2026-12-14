/**
 * Human-readable labels for AdminRole values shown in the UI.
 */
export function adminRoleLabel(
  role: "SUPER_ADMIN" | "ADMIN" | "SUPPORT",
): string {
  switch (role) {
    case "SUPER_ADMIN":
      return "Super Admin";
    case "ADMIN":
      return "Admin";
    case "SUPPORT":
      return "Support";
  }
}

export function adminStatusLabel(
  status: "INVITED" | "ACTIVE" | "DISABLED",
): string {
  switch (status) {
    case "INVITED":
      return "Invited";
    case "ACTIVE":
      return "Active";
    case "DISABLED":
      return "Suspended";
  }
}
