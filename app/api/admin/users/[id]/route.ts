import { NextRequest, NextResponse } from "next/server";
import { evaluatePassword } from "@/lib/passwordPolicy";
import {
  getUserProfileFromDb,
  requireAdminSession,
  sanitizePermissions,
} from "@/lib/serverPermissions";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession(request, "reglages");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "ID utilisateur manquant." }, { status: 400 });
  }
  if (id === auth.profile.id) {
    return NextResponse.json(
      { error: "Impossible de modifier vos propres droits depuis cette vue." },
      { status: 403 }
    );
  }

  const { adminDb, profile } = auth;

  const { data: targetRole } = await adminDb
    .from("user_roles")
    .select("role_code")
    .eq("user_id", id)
    .maybeSingle();

  if (targetRole?.role_code === "super_admin") {
    return NextResponse.json(
      { error: "Le compte Super Admin est protégé et ne peut pas être modifié ici." },
      { status: 403 }
    );
  }

  let body: {
    isActive?: unknown;
    permissions?: unknown;
    initialPassword?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Requête JSON invalide." }, { status: 400 });
  }

  // Mise à jour du statut actif/inactif
  if (typeof body.isActive === "boolean") {
    const { error } = await adminDb
      .from("user_roles")
      .update({ is_active: body.isActive })
      .eq("user_id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  // Mise à jour des permissions par page
  if (Array.isArray(body.permissions)) {
    const nextPermissions = sanitizePermissions(body.permissions);

    const { error: delError } = await adminDb
      .from("user_permissions")
      .delete()
      .eq("user_id", id);
    if (delError) {
      return NextResponse.json({ error: delError.message }, { status: 500 });
    }

    if (nextPermissions.length > 0) {
      const { error: insError } = await adminDb.from("user_permissions").insert(
        nextPermissions.map((page_id) => ({
          user_id: id,
          page_id,
          granted_by: profile.id,
        }))
      );
      if (insError) {
        return NextResponse.json({ error: insError.message }, { status: 500 });
      }
    }
  }

  // Définition d'un mot de passe initial (UNIQUEMENT si l'utilisateur n'en a pas encore)
  if (
    typeof body.initialPassword === "string" &&
    body.initialPassword.trim().length > 0
  ) {
    const pwd = body.initialPassword.trim();
    const pwdEval = evaluatePassword(pwd);
    if (!pwdEval.isValid) {
      return NextResponse.json(
        { error: pwdEval.firstError ?? "Mot de passe non conforme CNIL." },
        { status: 400 }
      );
    }

    const { data: authUserData } = await adminDb.auth.admin.getUserById(id);
    const alreadyHasPassword = Boolean(
      authUserData?.user?.last_sign_in_at || authUserData?.user?.email_confirmed_at
    );
    if (alreadyHasPassword) {
      return NextResponse.json(
        {
          error:
            "Cet utilisateur a déjà défini son mot de passe. Utilisez l'e-mail de réinitialisation.",
        },
        { status: 403 }
      );
    }

    const { error: pwdError } = await adminDb.auth.admin.updateUserById(id, {
      password: pwd,
      email_confirm: true,
    });
    if (pwdError) {
      return NextResponse.json({ error: pwdError.message }, { status: 500 });
    }
  }

  const updated = await getUserProfileFromDb(adminDb, id);
  return NextResponse.json({ user: updated });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession(request, "reglages");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "ID utilisateur manquant." }, { status: 400 });
  }
  if (id === auth.profile.id) {
    return NextResponse.json(
      { error: "Impossible de supprimer votre propre compte." },
      { status: 403 }
    );
  }

  const { adminDb } = auth;
  const { data: targetRole } = await adminDb
    .from("user_roles")
    .select("role_code")
    .eq("user_id", id)
    .maybeSingle();

  if (targetRole?.role_code === "super_admin") {
    return NextResponse.json(
      { error: "Le compte Super Admin est protégé et ne peut jamais être supprimé." },
      { status: 403 }
    );
  }

  const { error } = await adminDb.auth.admin.deleteUser(id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
