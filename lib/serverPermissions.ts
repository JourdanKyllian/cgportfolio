import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";
import {
  ADMIN_PAGES,
  hasAdminPageAccess,
  type AdminPageId,
  type AdminRole,
  type AdminUserRecord,
} from "@/lib/permissions";
import { ADMIN_SESSION_COOKIE, getVerifiedAdminUser } from "@/lib/adminAuth";

export function getServiceRoleClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function extractRequestToken(request: NextRequest): string | null {
  const authHeader = request.headers.get("authorization");
  if (authHeader?.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  return request.cookies.get(ADMIN_SESSION_COOKIE)?.value?.trim() || null;
}

const VALID_PAGE_IDS = new Set<string>(ADMIN_PAGES.map((p) => p.id));

export async function getUserProfileFromDb(
  adminDb: SupabaseClient,
  userId: string,
  fallbackEmail = ""
): Promise<AdminUserRecord | null> {
  const { data: roleRow } = await adminDb
    .from("user_roles")
    .select("user_id, role_code, display_name, is_active, created_at")
    .eq("user_id", userId)
    .maybeSingle();

  const { data: authData } = await adminDb.auth.admin.getUserById(userId);
  const authUser = authData?.user ?? null;

  const email = authUser?.email ?? fallbackEmail;
  const metaName =
    typeof authUser?.user_metadata?.name === "string"
      ? authUser.user_metadata.name.trim()
      : "";
  const name =
    roleRow?.display_name?.trim() ||
    metaName ||
    email.split("@")[0] ||
    "Utilisateur";

  const role: AdminRole =
    roleRow?.role_code === "super_admin" ? "super_admin" : "member";
  const isActive = roleRow ? roleRow.is_active !== false : true;
  const hasPassword = Boolean(authUser?.last_sign_in_at || authUser?.email_confirmed_at);

  if (role === "super_admin") {
    return {
      id: userId,
      name,
      email,
      role,
      isActive,
      hasPassword: true,
      permissions: ADMIN_PAGES.map((p) => p.id),
      createdAt: roleRow?.created_at ?? authUser?.created_at ?? new Date().toISOString(),
    };
  }

  const { data: permRows } = await adminDb
    .from("user_permissions")
    .select("page_id")
    .eq("user_id", userId);

  const permissions: AdminPageId[] = (permRows ?? [])
    .map((r) => String(r.page_id))
    .filter((id): id is AdminPageId => VALID_PAGE_IDS.has(id));

  return {
    id: userId,
    name,
    email,
    role,
    isActive,
    hasPassword,
    permissions,
    createdAt: roleRow?.created_at ?? authUser?.created_at ?? new Date().toISOString(),
  };
}

export async function requireAdminSession(
  request: NextRequest,
  requiredPage?: AdminPageId
): Promise<
  | { ok: true; adminDb: SupabaseClient; profile: AdminUserRecord }
  | { ok: false; status: number; error: string }
> {
  const token = extractRequestToken(request);
  const verified = await getVerifiedAdminUser(token);
  if (!verified) {
    return { ok: false, status: 401, error: "Session invalide ou expirée." };
  }

  const adminDb = getServiceRoleClient();
  if (!adminDb) {
    return {
      ok: false,
      status: 500,
      error: "SUPABASE_SERVICE_ROLE_KEY manquante côté serveur.",
    };
  }

  const profile = await getUserProfileFromDb(
    adminDb,
    verified.id,
    verified.email ?? ""
  );
  if (!profile || !profile.isActive) {
    return { ok: false, status: 403, error: "Compte désactivé ou introuvable." };
  }

  if (requiredPage && !hasAdminPageAccess(profile, requiredPage)) {
    return { ok: false, status: 403, error: "Accès refusé à cette section." };
  }

  return { ok: true, adminDb, profile };
}

export function sanitizePermissions(input: unknown): AdminPageId[] {
  if (!Array.isArray(input)) return [];
  const unique = new Set<AdminPageId>();
  for (const raw of input) {
    if (typeof raw === "string" && VALID_PAGE_IDS.has(raw)) {
      unique.add(raw as AdminPageId);
    }
  }
  return Array.from(unique);
}
