import { NextRequest, NextResponse } from "next/server";
import { ERROR_MESSAGES } from "@/lib/errors";
import { R2_SOFT_CAP_BYTES } from "@/lib/r2Quota";
import {
  deleteObjectFromR2,
  fetchR2BucketUsage,
  getR2CredentialsFromEnv,
  uploadObjectToR2,
} from "@/lib/r2Usage";
import { requireAdminSession } from "@/lib/serverPermissions";

// Photos uniquement (toutes les vidéos passent par YouTube, zéro RAW/MP4/WebM sur R2).
// Les images sont converties en WebP dans le navigateur avant l'envoi.
const ALLOWED_MIME_TYPES = new Set([
  "image/webp",
  "image/jpeg",
  "image/png",
  "image/avif",
  "image/heic",
  "image/heif",
]);

const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 Mo max par fichier

function sanitizeSegment(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function isSafeStoragePath(path: string): boolean {
  if (!path || path.length > 300) return false;
  if (path.startsWith("/") || path.includes("..") || path.includes("\\")) {
    return false;
  }
  return /^[a-z0-9._/-]+$/i.test(path);
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminSession(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const creds = getR2CredentialsFromEnv();
  const baseUrl = process.env.NEXT_PUBLIC_MEDIA_BASE_URL?.trim().replace(/\/+$/, "");
  if (!creds || !baseUrl) {
    return NextResponse.json(
      {
        error:
          "Stockage Cloudflare R2 non encore activé. Ajoutez la carte bancaire sur R2 puis renseignez les variables R2_*.",
      },
      { status: 503 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: ERROR_MESSAGES.HTTP_400 },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  const rawFolder = String(formData.get("folder") ?? "portfolio");

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: ERROR_MESSAGES.HTTP_400 },
      { status: 400 }
    );
  }

  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: ERROR_MESSAGES.UPLOAD_INVALID_TYPE },
      { status: 415 }
    );
  }

  if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
    return NextResponse.json(
      { error: ERROR_MESSAGES.UPLOAD_TOO_LARGE },
      { status: 413 }
    );
  }

  // Garde-fou quota côté serveur AVANT l'envoi vers R2 (plafond gratuit 9,99 Go SI)
  try {
    const usage = await fetchR2BucketUsage(creds);
    if (usage.usedBytes + file.size > R2_SOFT_CAP_BYTES) {
      return NextResponse.json(
        { error: ERROR_MESSAGES.UPLOAD_QUOTA_EXCEEDED },
        { status: 507 }
      );
    }
  } catch (error) {
    console.error("Erreur vérification quota R2:", error);
    return NextResponse.json(
      { error: ERROR_MESSAGES.HTTP_502 },
      { status: 502 }
    );
  }

  const cleanFolder = rawFolder
    .split("/")
    .map(sanitizeSegment)
    .filter(Boolean)
    .join("/") || "portfolio";
  const safeName = sanitizeSegment(file.name || "media") || "media";
  const randomSuffix = Math.random().toString(36).slice(2, 7);
  const storagePath = `${cleanFolder}/${Date.now()}-${randomSuffix}-${safeName}`;

  try {
    const buffer = new Uint8Array(await file.arrayBuffer());
    await uploadObjectToR2({
      creds,
      objectKey: storagePath,
      body: buffer,
      contentType: file.type,
    });

    return NextResponse.json({
      storagePath,
      publicUrl: `${baseUrl}/${storagePath}`,
    });
  } catch (error) {
    console.error("Erreur upload R2:", error);
    return NextResponse.json(
      { error: ERROR_MESSAGES.UPLOAD_FAILED },
      { status: 502 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdminSession(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const creds = getR2CredentialsFromEnv();
  if (!creds) {
    return NextResponse.json(
      { error: "Stockage Cloudflare R2 non activé." },
      { status: 503 }
    );
  }

  let body: { storagePath?: unknown };
  try {
    body = (await request.json()) as { storagePath?: unknown };
  } catch {
    return NextResponse.json(
      { error: ERROR_MESSAGES.HTTP_400 },
      { status: 400 }
    );
  }

  const storagePath =
    typeof body.storagePath === "string" ? body.storagePath.trim() : "";
  if (!isSafeStoragePath(storagePath)) {
    return NextResponse.json(
      { error: ERROR_MESSAGES.HTTP_400 },
      { status: 400 }
    );
  }

  try {
    await deleteObjectFromR2({ creds, objectKey: storagePath });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Erreur suppression R2:", error);
    return NextResponse.json(
      { error: ERROR_MESSAGES.HTTP_502 },
      { status: 502 }
    );
  }
}
