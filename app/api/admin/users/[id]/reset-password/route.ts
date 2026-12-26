import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/serverPermissions";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession(request, "reglages");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const { adminDb } = auth;
  const { data: target, error: targetError } =
    await adminDb.auth.admin.getUserById(id);

  if (targetError || !target?.user?.email) {
    return NextResponse.json(
      { error: "Utilisateur introuvable." },
      { status: 404 }
    );
  }

  const email = target.user.email;
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || request.nextUrl.origin;
  const redirectTo = `${siteUrl.replace(/\/+$/, "")}/admin/login`;

  const alreadyConfirmed = Boolean(
    target.user.last_sign_in_at || target.user.email_confirmed_at
  );

  if (!alreadyConfirmed) {
    const { error } = await adminDb.auth.admin.inviteUserByEmail(email, {
      redirectTo,
    });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true, mode: "invite" });
  }

  const { error } = await adminDb.auth.resetPasswordForEmail(email, {
    redirectTo,
  });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, mode: "reset" });
}
