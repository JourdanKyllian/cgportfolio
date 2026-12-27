import { NextResponse } from "next/server";
import { fetchR2BucketUsage, getR2CredentialsFromEnv } from "@/lib/r2Usage";

const FREE_TIER_LIMIT_BYTES = 10_000_000_000; // 10 Go gratuits (SI, comme facturé par Cloudflare R2)

export async function GET() {
  const creds = getR2CredentialsFromEnv();

  // En mode aperçu local (ou avant activation R2), on renvoie 0 / 10 Go
  if (!creds) {
    return NextResponse.json({
      usedBytes: 0,
      limitBytes: FREE_TIER_LIMIT_BYTES,
      objectCount: 0,
      mode: "preview",
    });
  }

  try {
    const usage = await fetchR2BucketUsage(creds);

    return NextResponse.json({
      usedBytes: usage.usedBytes,
      limitBytes: FREE_TIER_LIMIT_BYTES,
      objectCount: usage.objectCount,
      mode: "configured",
    });
  } catch (error) {
    console.error("Erreur lecture quota Cloudflare R2:", error);
    return NextResponse.json(
      {
        error: "Impossible de lire l'utilisation réelle du bucket Cloudflare R2.",
        usedBytes: 0,
        limitBytes: FREE_TIER_LIMIT_BYTES,
        objectCount: 0,
        mode: "error",
      },
      { status: 502 }
    );
  }
}
