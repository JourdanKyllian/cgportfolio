import { describe, expect, it } from "vitest";
import {
  ADMIN_PAGES,
  DEFAULT_ADMIN_USERS,
  createMemberUser,
  getGroupPageIds,
  hasAdminPageAccess,
  toggleUserPermission,
} from "@/lib/permissions";

describe("permissions", () => {
  it("accorde tous les accès au super_admin actif", () => {
    const owner = DEFAULT_ADMIN_USERS[0];
    for (const page of ADMIN_PAGES) {
      expect(hasAdminPageAccess(owner, page.id)).toBe(true);
    }
  });

  it("refuse tous les accès si l'utilisateur est null, undefined ou désactivé", () => {
    expect(hasAdminPageAccess(null, "dashboard")).toBe(false);
    expect(hasAdminPageAccess(undefined, "dashboard")).toBe(false);
    expect(
      hasAdminPageAccess(
        { role: "super_admin", isActive: false, permissions: ["dashboard"] },
        "dashboard"
      )
    ).toBe(false);
    expect(
      hasAdminPageAccess(
        { role: "member", isActive: false, permissions: ["dashboard"] },
        "dashboard"
      )
    ).toBe(false);
  });

  it("crée un membre avec ZERO accès par défaut et normalise nom/email", () => {
    const member = createMemberUser({
      id: "u-1",
      name: "  Camille Laurent  ",
      email: "  CAMILLE@Exemple.FR ",
      createdAt: "2026-12-24T12:00:00.000Z",
    });

    expect(member).toEqual({
      id: "u-1",
      name: "Camille Laurent",
      email: "camille@exemple.fr",
      role: "member",
      isActive: true,
      hasPassword: false,
      permissions: [],
      createdAt: "2026-12-24T12:00:00.000Z",
    });

    for (const page of ADMIN_PAGES) {
      expect(hasAdminPageAccess(member, page.id)).toBe(false);
    }
  });

  it("ajoute puis retire une permission pour un membre", () => {
    const member = createMemberUser({
      id: "u-2",
      name: "Lucas",
      email: "lucas@exemple.fr",
    });

    const withDashboard = toggleUserPermission(member, "dashboard");
    expect(hasAdminPageAccess(withDashboard, "dashboard")).toBe(true);
    expect(hasAdminPageAccess(withDashboard, "logs")).toBe(false);
    expect(hasAdminPageAccess(withDashboard, "reglages")).toBe(false);

    const withoutDashboard = toggleUserPermission(withDashboard, "dashboard");
    expect(withoutDashboard.permissions).toEqual([]);
    expect(hasAdminPageAccess(withoutDashboard, "dashboard")).toBe(false);
  });

  it("ne modifie jamais les permissions d'un super_admin", () => {
    const owner = DEFAULT_ADMIN_USERS[0];
    const unchanged = toggleUserPermission(owner, "logs");
    expect(unchanged).toBe(owner);
  });

  it("retourne les identifiants de pages par groupe", () => {
    expect(getGroupPageIds("Portfolio")).toEqual([
      "dashboard",
      "disciplines",
      "partenaires",
      "configuration",
    ]);
    expect(getGroupPageIds("Activité")).toEqual([
      "activite",
      "prestations",
      "cartes-cadeaux",
      "clients",
      "comptes-rendus",
    ]);
    expect(getGroupPageIds("Autre")).toEqual(["logs"]);
    expect(getGroupPageIds("Système")).toEqual(["reglages"]);
  });
});
