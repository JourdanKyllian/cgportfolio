"use server";

import { getAdminDb } from "@/lib/supabase";
import { getVerifiedAdminUser } from "@/lib/adminAuth";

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
  const user = await getVerifiedAdminUser(accessToken);
  const db = getAdminDb(accessToken);
  if (!user || !db) return;

  try {
    await db.from("admin_activity_logs").insert([
      {
        user_id: user.id,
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
