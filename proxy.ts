import { NextRequest, NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE, verifyAdminAccessToken } from "@/lib/adminAuth";
import { isSupabaseConfigured } from "@/lib/supabase";

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};

/**
 * Intercepte `/admin/*` (hors `/admin/login`).
 * Lorsque le backend Supabase est configuré, vérifie le cookie HttpOnly de session.
 * En mode maquette/frontend sans backend configuré, laisse l'accès libre pour preview.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin/login" || !isSupabaseConfigured()) {
    const res = NextResponse.next();
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    return res;
  }

  const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  const isAdmin = await verifyAdminAccessToken(token);

  if (!isAdmin) {
    const loginUrl = new URL("/admin/login", request.url);
    const redirectRes = NextResponse.redirect(loginUrl);
    redirectRes.headers.set("X-Robots-Tag", "noindex, nofollow");
    return redirectRes;
  }

  const res = NextResponse.next();
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}
