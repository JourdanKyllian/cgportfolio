import { createClient } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

export const ADMIN_SESSION_COOKIE = "cg_admin_token";

const SECURITY_LOG_THROTTLE_MS = 60_000;
let lastSecurityLogAt = 0;

async function logRejectedAdminAttempt(reason: string): Promise<void> {
  const now = Date.now();
  if (now - lastSecurityLogAt < SECURITY_LOG_THROTTLE_MS) return;
  lastSecurityLogAt = now;

  console.warn(`[SECURITY] Accès admin refusé : ${reason}`);
}

export interface VerifiedAdminUser {
  readonly id: string;
  readonly email?: string;
}

/**
 * Vérifie côté serveur qu'un jeton d'accès Supabase correspond à un utilisateur
 * authentifié de l'instance dédiée (et actif dans `user_roles` si la table est présente).
 */
export async function getVerifiedAdminUser(
  accessToken: string | null | undefined
): Promise<VerifiedAdminUser | null> {
  if (!supabase || !accessToken || !accessToken.trim()) {
    return null;
  }

  const token = accessToken.trim();

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      void logRejectedAdminAttempt("Jeton invalide ou expiré");
      return null;
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    if (url && serviceKey) {
      const adminDb = createClient(url, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data: roleRow, error: roleError } = await adminDb
        .from("user_roles")
        .select("is_active")
        .eq("user_id", data.user.id)
        .maybeSingle();

      // Si la table existe et que le compte est explicitement désactivé, on refuse
      if (!roleError && roleRow && roleRow.is_active === false) {
        void logRejectedAdminAttempt(
          `Compte désactivé (${data.user.email || data.user.id})`
        );
        return null;
      }
    }

    return { id: data.user.id, email: data.user.email };
  } catch {
    return null;
  }
}

export async function verifyAdminAccessToken(
  accessToken: string | null | undefined
): Promise<boolean> {
  const user = await getVerifiedAdminUser(accessToken);
  return user !== null;
}
