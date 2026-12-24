"use server";

import { getAdminDb } from "@/lib/supabase";
import { verifyAdminAccessToken } from "@/lib/adminAuth";

export interface RecordActivityInput {
  actor: string;
  action: string;
  entity_type: string;
  entity_label: string;
}

export async function recordAdminActivity(
  input: RecordActivityInput,
  accessToken?: string | null
): Promise<void> {
  const isAdmin = await verifyAdminAccessToken(accessToken);
  const userId = process.env.NEXT_PUBLIC_PORTFOLIO_USER_ID?.trim();
  const db = getAdminDb(accessToken);
  if (!isAdmin || !userId || !db) return;

  try {
    await db.from("admin_activity_logs").insert([
      {
        user_id: userId,
        actor: input.actor.slice(0, 60),
        action: input.action.slice(0, 60),
        entity_type: input.entity_type.slice(0, 60),
        entity_label: input.entity_label.slice(0, 140),
      },
    ]);
  } catch {
    // Silencieux si la table n'est pas encore créée
  }
}
