import { NextRequest, NextResponse } from "next/server";
import { ERROR_MESSAGES } from "@/lib/errors";
import { R2_SOFT_CAP_BYTES } from "@/lib/r2Quota";
import {
  deleteObjectFromR2,
  fetchR2BucketUsage,
  getR2CredentialsFromEnv,
  listR2ObjectsByPrefix,
  uploadObjectToR2,
} from "@/lib/r2Usage";
import { requireAdminSession } from "@/lib/serverPermissions";

// Photos uniquement sur les dossiers standards (galeries, partenaires, clients).
// Exception unique : le dossier "hero" accepte 1 seul fichier (photo WebP OU 1 seule vidéo MP4 muette).
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/webp",
  "image/jpeg",
  "image/png",
  "image/avif",
  "image/heic",
  "image/heif",
]);

const ALLOWED_HERO_VIDEO_MIME_TYPES = new Set(["video/mp4"]);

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

  const cleanFolder =
    rawFolder
      .split("/")
      .map(sanitizeSegment)
      .filter(Boolean)
      .join("/") || "portfolio";
  const isHeroFolder = cleanFolder === "hero";

  const isAllowedImage = ALLOWED_IMAGE_MIME_TYPES.has(file.type);
  const isAllowedHeroVideo =
    isHeroFolder && ALLOWED_HERO_VIDEO_MIME_TYPES.has(file.type);

  if (!isAllowedImage && !isAllowedHeroVideo) {
    return NextResponse.json(
      {
        error: isHeroFolder
          ? "Format non autorisé pour l'arrière-plan (images JPG/PNG/WebP/AVIF/HEIC ou vidéo MP4 uniquement)."
          : ERROR_MESSAGES.UPLOAD_INVALID_TYPE,
      },
      { status: 415 }
    );
  }

  if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
    return NextResponse.json(
      { error: ERROR_MESSAGES.UPLOAD_TOO_LARGE },
      { status: 413 }
    );
  }

  // Pour "hero", on liste d'abord les anciens fichiers afin de :
  // 1) les déduire du quota lors du remplacement ;
  // 2) les supprimer tous après l'upload (garantit 1 seul fichier max, jamais 2 MP4).
  let previousHeroObjects: Array<{ key: string; size: number }> = [];
  try {
    const usage = await fetchR2BucketUsage(creds);
    if (isHeroFolder) {
      previousHeroObjects = await listR2ObjectsByPrefix(creds, "hero/");
    }
    const reclaimableBytes = previousHeroObjects.reduce(
      (sum, obj) => sum + obj.size,
      0
    );
    if (usage.usedBytes - reclaimableBytes + file.size > R2_SOFT_CAP_BYTES) {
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

    // Purge systématique de tous les anciens médias de fond (garantit 1 seul fichier dans hero/)
    let deletedCount = 0;
    if (isHeroFolder && previousHeroObjects.length > 0) {
      for (const oldObj of previousHeroObjects) {
        if (oldObj.key === storagePath) continue;
        try {
          await deleteObjectFromR2({ creds, objectKey: oldObj.key });
          deletedCount += 1;
        } catch (delErr) {
          console.error("Erreur suppression ancien hero R2:", oldObj.key, delErr);
        }
      }
    }

    return NextResponse.json({
      storagePath,
      publicUrl: `${baseUrl}/${storagePath}`,
      replacedHeroFiles: deletedCount,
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

  let body: { storagePath?: unknown; clearHero?: unknown };
  try {
    body = (await request.json()) as {
      storagePath?: unknown;
      clearHero?: unknown;
    };
  } catch {
    return NextResponse.json(
      { error: ERROR_MESSAGES.HTTP_400 },
      { status: 400 }
    );
  }

  // Purge complète du dossier "hero/" (retour à l'image par défaut)
  if (body.clearHero === true) {
    try {
      const heroObjects = await listR2ObjectsByPrefix(creds, "hero/");
      for (const obj of heroObjects) {
        await deleteObjectFromR2({ creds, objectKey: obj.key });
      }
      return NextResponse.json({ ok: true, deletedCount: heroObjects.length });
    } catch (error) {
      console.error("Erreur purge hero R2:", error);
      return NextResponse.json(
        { error: ERROR_MESSAGES.HTTP_502 },
        { status: 502 }
      );
    }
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
