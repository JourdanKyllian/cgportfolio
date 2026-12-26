import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/serverPermissions";

export async function GET(request: NextRequest) {
  const auth = await requireAdminSession(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  return NextResponse.json({ user: auth.profile });
}
