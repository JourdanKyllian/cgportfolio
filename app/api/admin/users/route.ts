import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_PAGES,
  type AdminPageId,
  type AdminRole,
  type AdminUserRecord,
} from "@/lib/permissions";
import { requireAdminSession } from "@/lib/serverPermissions";

const VALID_PAGE_IDS = new Set<string>(ADMIN_PAGES.map((p) => p.id));

export async function GET(request: NextRequest) {
  const auth = await requireAdminSession(request, "reglages");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { adminDb } = auth;

  const [{ data: listData, error: listError }, { data: roleRows }, { data: permRows }] =
    await Promise.all([
      adminDb.auth.admin.listUsers({ perPage: 200 }),
      adminDb
        .from("user_roles")
        .select("user_id, role_code, display_name, is_active, created_at"),
      adminDb.from("user_permissions").select("user_id, page_id"),
    ]);

  if (listError) {
    return NextResponse.json(
      { error: listError.message || "Erreur lecture des utilisateurs." },
      { status: 500 }
    );
  }

  const roleMap = new Map(
    (roleRows ?? []).map((r) => [String(r.user_id), r])
  );
  const permMap = new Map<string, AdminPageId[]>();
  for (const row of permRows ?? []) {
    const uid = String(row.user_id);
    const pid = String(row.page_id);
    if (!VALID_PAGE_IDS.has(pid)) continue;
    const list = permMap.get(uid) ?? [];
    list.push(pid as AdminPageId);
    permMap.set(uid, list);
  }

  const users: AdminUserRecord[] = (listData?.users ?? []).map((u) => {
    const roleRow = roleMap.get(u.id);
    const role: AdminRole =
      roleRow?.role_code === "super_admin" ? "super_admin" : "member";
    const metaName =
      typeof u.user_metadata?.name === "string" ? u.user_metadata.name.trim() : "";
    const email = u.email ?? "";
    const name =
      roleRow?.display_name?.trim() ||
      metaName ||
      email.split("@")[0] ||
      "Utilisateur";

    return {
      id: u.id,
      name,
      email,
      role,
      isActive: roleRow ? roleRow.is_active !== false : true,
      hasPassword:
        role === "super_admin" ||
        Boolean(u.last_sign_in_at || u.email_confirmed_at),
      permissions:
        role === "super_admin"
          ? ADMIN_PAGES.map((p) => p.id)
          : permMap.get(u.id) ?? [],
      createdAt: roleRow?.created_at ?? u.created_at ?? new Date().toISOString(),
    };
  });

  return NextResponse.json({ users, currentUserId: auth.profile.id });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminSession(request, "reglages");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: { name?: unknown; email?: unknown };
  try {
    body = (await request.json()) as { name?: unknown; email?: unknown };
  } catch {
    return NextResponse.json({ error: "Requête JSON invalide." }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

  if (!name || !email || !email.includes("@")) {
    return NextResponse.json(
      { error: "Merci de renseigner un nom et une adresse e-mail valides." },
      { status: 400 }
    );
  }

  const { adminDb, profile } = auth;

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || request.nextUrl.origin;

  // Crée l'utilisateur dans Supabase Auth et lui envoie un e-mail d'invitation
  const { data: invited, error: inviteError } =
    await adminDb.auth.admin.inviteUserByEmail(email, {
      data: { name },
      redirectTo: `${siteUrl.replace(/\/+$/, "")}/admin/login`,
    });

  if (inviteError || !invited?.user) {
    return NextResponse.json(
      {
        error:
          inviteError?.message ||
          "Impossible de créer ou d'inviter cet utilisateur.",
      },
      { status: 400 }
    );
  }

  const newUserId = invited.user.id;

  // Assure la présence du profil 'member' (idempotent avec le trigger on_auth_user_created)
  await adminDb.from("user_roles").upsert(
    {
      user_id: newUserId,
      role_code: "member",
      display_name: name,
      is_active: true,
      assigned_by: profile.id,
    },
    { onConflict: "user_id" }
  );

  // 0 accès par défaut (aucune ligne dans user_permissions)
  const record: AdminUserRecord = {
    id: newUserId,
    name,
    email,
    role: "member",
    isActive: true,
    hasPassword: false,
    permissions: [],
    createdAt: invited.user.created_at ?? new Date().toISOString(),
  };

  return NextResponse.json({ user: record }, { status: 201 });
}
