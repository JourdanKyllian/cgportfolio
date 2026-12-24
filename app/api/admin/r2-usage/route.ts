import { NextResponse } from "next/server";
import { fetchR2BucketUsage } from "@/lib/r2Usage";

const FREE_TIER_LIMIT_BYTES = 10_000_000_000; // 10 Go gratuits (SI, comme facturé par Cloudflare R2)

export async function GET() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucketName = process.env.R2_BUCKET_NAME?.trim();

  // En mode aperçu local (ou avant branchement du bucket R2), on renvoie 0 / 10 Go
  if (!accountId || !accessKeyId || !secretAccessKey || !bucketName) {
    return NextResponse.json({
      usedBytes: 0,
      limitBytes: FREE_TIER_LIMIT_BYTES,
      objectCount: 0,
      mode: "preview",
    });
  }

  try {
    const usage = await fetchR2BucketUsage({
      accountId,
      accessKeyId,
      secretAccessKey,
      bucketName,
    });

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
