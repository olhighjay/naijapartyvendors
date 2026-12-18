import { describe, expect, it } from "vitest";
import {
  canAccessAdminPath,
  canSeeNavHref,
  hasPermission,
} from "@/utils/admin-permissions";

describe("admin permissions", () => {
  it("gives Super Admin settings and everything else", () => {
    expect(hasPermission("SUPER_ADMIN", "settings.manage")).toBe(true);
    expect(hasPermission("SUPER_ADMIN", "vendors.write")).toBe(true);
    expect(canSeeNavHref("SUPER_ADMIN", "/admin/settings")).toBe(true);
  });

  it("blocks Admin from settings but allows internal users", () => {
    expect(hasPermission("ADMIN", "settings.manage")).toBe(false);
    expect(hasPermission("ADMIN", "internal_users.manage")).toBe(true);
    expect(hasPermission("ADMIN", "vendors.write")).toBe(true);
    expect(canSeeNavHref("ADMIN", "/admin/settings")).toBe(false);
    expect(canSeeNavHref("ADMIN", "/admin/internal-users")).toBe(true);
  });

  it("limits Support to support, read vendors/ratings, and profile", () => {
    expect(hasPermission("SUPPORT", "support.manage")).toBe(true);
    expect(hasPermission("SUPPORT", "vendors.read")).toBe(true);
    expect(hasPermission("SUPPORT", "vendors.write")).toBe(false);
    expect(hasPermission("SUPPORT", "ratings.read")).toBe(true);
    expect(hasPermission("SUPPORT", "ratings.write")).toBe(false);
    expect(hasPermission("SUPPORT", "categories.manage")).toBe(false);
    expect(hasPermission("SUPPORT", "analytics.view")).toBe(false);
    expect(hasPermission("SUPPORT", "internal_users.manage")).toBe(false);
    expect(hasPermission("SUPPORT", "data.export")).toBe(false);
    expect(hasPermission("ADMIN", "data.export")).toBe(true);

    expect(canAccessAdminPath("SUPPORT", "/admin/vendors")).toBe(true);
    expect(canAccessAdminPath("SUPPORT", "/admin/vendors/new")).toBe(false);
    expect(
      canAccessAdminPath("SUPPORT", "/admin/vendors/abc/edit"),
    ).toBe(false);
    expect(canAccessAdminPath("SUPPORT", "/admin/categories")).toBe(false);
    expect(canAccessAdminPath("SUPPORT", "/admin/support")).toBe(true);
  });
});
