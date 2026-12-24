export type AdminRole = "super_admin" | "member";

export type AdminPageId =
  | "dashboard"
  | "disciplines"
  | "partenaires"
  | "configuration"
  | "activite"
  | "prestations"
  | "cartes-cadeaux"
  | "clients"
  | "comptes-rendus"
  | "logs"
  | "reglages";

export interface AdminPageDef {
  readonly id: AdminPageId;
  readonly label: string;
  readonly href: string;
  readonly group: "Portfolio" | "Activité" | "Autre" | "Système";
  readonly superAdminByDefault?: boolean;
}

export const ADMIN_PAGES: readonly AdminPageDef[] = [
  // Portfolio
  { id: "dashboard", label: "Projets", href: "/admin/dashboard", group: "Portfolio" },
  { id: "disciplines", label: "Catégories", href: "/admin/disciplines", group: "Portfolio" },
  { id: "partenaires", label: "Sponsors", href: "/admin/partenaires", group: "Portfolio" },
  { id: "configuration", label: "Configuration", href: "/admin/configuration", group: "Portfolio", superAdminByDefault: true },

  // Activité
  { id: "activite", label: "Comptabilité", href: "/admin/activite", group: "Activité" },
  { id: "prestations", label: "Prestations", href: "/admin/prestations", group: "Activité" },
  { id: "cartes-cadeaux", label: "Cartes cadeaux", href: "/admin/cartes-cadeaux", group: "Activité" },
  { id: "clients", label: "Clients", href: "/admin/clients", group: "Activité" },
  { id: "comptes-rendus", label: "Comptes-rendus", href: "/admin/comptes-rendus", group: "Activité" },

  // Autre & Système (réservés au Super Admin par défaut)
  { id: "logs", label: "Logs", href: "/admin/logs", group: "Autre", superAdminByDefault: true },
  { id: "reglages", label: "Réglages & Utilisateurs", href: "/admin/reglages", group: "Système", superAdminByDefault: true },
] as const;

export interface AdminUserRecord {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly role: AdminRole;
  readonly isActive: boolean;
  /** Indique si l'utilisateur a déjà défini un mot de passe (empêche la réinitialisation directe par un tiers). */
  readonly hasPassword?: boolean;
  /** Liste explicite des pages autorisées (vide [] par défaut pour tout nouvel utilisateur). */
  readonly permissions: readonly AdminPageId[];
  readonly createdAt: string;
}

export const DEFAULT_ADMIN_USERS: readonly AdminUserRecord[] = [
  {
    id: "owner-1",
    name: "Propriétaire Studio",
    email: "studio@cgaudiovisuel.fr",
    role: "super_admin",
    isActive: true,
    hasPassword: true,
    permissions: ADMIN_PAGES.map((p) => p.id),
    createdAt: "2026-01-01T00:00:00.000Z",
  },
];

export const ADMIN_USERS_STORAGE_KEY = "cg_admin_users_v1";

/**
 * Vérifie si un utilisateur a accès à une page admin donnée.
 * - Un compte désactivé n'a jamais accès.
 * - Un `super_admin` actif a accès à toutes les pages.
 * - Un membre (`member`) n'a accès strictement qu'aux pages explicitement cochées (`permissions`).
 */
export function hasAdminPageAccess(
  user: Pick<AdminUserRecord, "role" | "isActive" | "permissions"> | null | undefined,
  pageId: AdminPageId
): boolean {
  if (!user || !user.isActive) return false;
  if (user.role === "super_admin") return true;
  return user.permissions.includes(pageId);
}

/**
 * Crée un nouvel utilisateur admin avec ZÉRO droit par défaut (`permissions: []`).
 */
export function createMemberUser(params: {
  id: string;
  name: string;
  email: string;
  createdAt?: string;
}): AdminUserRecord {
  return {
    id: params.id,
    name: params.name.trim(),
    email: params.email.trim().toLowerCase(),
    role: "member",
    isActive: true,
    hasPassword: false,
    permissions: [],
    createdAt: params.createdAt ?? new Date().toISOString(),
  };
}

/**
 * Active ou désactive l'accès à une page précise pour un utilisateur.
 */
export function toggleUserPermission(
  user: AdminUserRecord,
  pageId: AdminPageId
): AdminUserRecord {
  if (user.role === "super_admin") return user;
  const has = user.permissions.includes(pageId);
  return {
    ...user,
    permissions: has
      ? user.permissions.filter((p) => p !== pageId)
      : [...user.permissions, pageId],
  };
}

export function getGroupPageIds(
  group: AdminPageDef["group"]
): AdminPageId[] {
  return ADMIN_PAGES.filter((p) => p.group === group).map((p) => p.id);
}
