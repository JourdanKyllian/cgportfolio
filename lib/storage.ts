import { supabase } from "@/lib/supabase";

export const MEDIA_BUCKET = process.env.R2_BUCKET_NAME?.trim() || "cg-media";

export type StorageDriver = "local-mock" | "r2" | "supabase" | "object-storage";

export interface StorageConfig {
  readonly driver: StorageDriver;
  readonly baseUrl: string;
}

const DEFAULT_CONFIG: StorageConfig = {
  driver:
    (process.env.NEXT_PUBLIC_STORAGE_DRIVER as StorageDriver | undefined) ?? "local-mock",
  baseUrl: process.env.NEXT_PUBLIC_MEDIA_BASE_URL ?? "",
};

/**
 * Résout un chemin média en URL affichable (URL absolue, Cloudflare R2, ou asset local).
 * Pour R2, privilégier des images optimisées (WebP/AVIF) sans fichiers RAW.
 */
export function getMediaUrl(path: string, config: StorageConfig = DEFAULT_CONFIG): string {
  if (!path) return "/images/hero-poster.jpg";
  if (
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("blob:")
  ) {
    return path;
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  if (config.driver === "local-mock" || !config.baseUrl) {
    return normalizedPath;
  }

  const cleanBase = config.baseUrl.replace(/\/+$/, "");
  return `${cleanBase}${normalizedPath}`;
}

/**
 * Extrait l'identifiant d'une vidéo YouTube depuis une URL standard, courte, Shorts ou embed.
 */
export function extractYoutubeId(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const regex of patterns) {
    const match = trimmed.match(regex);
    if (match?.[1]) return match[1];
  }
  return null;
}

/**
 * Retourne l'URL d'intégration YouTube (mode confidentialité renforcée) ou null si ce n'est pas une URL YouTube.
 */
export function getYoutubeEmbedUrl(url: string): string | null {
  const id = extractYoutubeId(url);
  if (!id) return null;
  return `https://www.youtube-nocookie.com/embed/${id}?rel=0`;
}

/**
 * Retourne la configuration Hero par défaut (photo haute qualité sur R2 ou local,
 * prête à basculer sur une vidéo si configurée).
 */
export function getHeroMedia(): {
  readonly mode: "image" | "video";
  readonly videoSrc: string | null;
  readonly posterSrc: string;
} {
  const configuredVideo = process.env.NEXT_PUBLIC_HERO_VIDEO_URL?.trim();
  const hasVideo = Boolean(configuredVideo && configuredVideo.length > 0);
  return {
    mode: hasVideo ? "video" : "image",
    videoSrc: hasVideo ? configuredVideo! : null,
    posterSrc: getMediaUrl("/images/hero-poster.jpg"),
  };
}

function sanitizeFilename(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9.\-_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Téléverse un fichier image optimisé vers le bucket configuré.
 */
export async function uploadMediaToStorage(
  file: File,
  folder: string
): Promise<{ storagePath: string; publicUrl: string } | { error: string }> {
  if (!supabase) {
    return { error: "Stockage distant non configuré." };
  }

  const safeName = sanitizeFilename(file.name || "media");
  const timestamp = Date.now();
  const randomSuffix = Math.random().toString(36).slice(2, 7);
  const cleanFolder = folder.replace(/^\/+|\/+$/g, "");
  const storagePath = `${cleanFolder}/${timestamp}-${randomSuffix}-${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(storagePath, file, {
      cacheControl: "31536000",
      upsert: false,
    });

  if (uploadError) {
    return { error: uploadError.message };
  }

  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(storagePath);
  return {
    storagePath,
    publicUrl: data.publicUrl,
  };
}

export async function deleteMediaFromStorage(storagePath: string): Promise<void> {
  if (!supabase || !storagePath) return;
  await supabase.storage.from(MEDIA_BUCKET).remove([storagePath]);
}
