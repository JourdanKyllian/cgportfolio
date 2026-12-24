import { NextResponse } from "next/server";

const FREE_TIER_LIMIT_BYTES = 10_000_000_000; // 10 Go gratuits (SI, comme facturé par Cloudflare R2)

export async function GET() {
  const hasR2Config = Boolean(
    process.env.R2_ACCOUNT_ID?.trim() &&
      process.env.R2_ACCESS_KEY_ID?.trim() &&
      process.env.R2_SECRET_ACCESS_KEY?.trim() &&
      process.env.R2_BUCKET_NAME?.trim()
  );

  // En mode aperçu local (ou avant branchement du bucket R2), on renvoie 0 / 10 Go
  // prêt à être alimenté par ListObjectsV2 sur Cloudflare R2.
  if (!hasR2Config) {
    return NextResponse.json({
      usedBytes: 0,
      limitBytes: FREE_TIER_LIMIT_BYTES,
      objectCount: 0,
      mode: "preview",
    });
  }

  return NextResponse.json({
    usedBytes: 0,
    limitBytes: FREE_TIER_LIMIT_BYTES,
    objectCount: 0,
    mode: "configured",
  });
}
