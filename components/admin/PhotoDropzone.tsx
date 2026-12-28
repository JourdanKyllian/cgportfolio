"use client";

import { useRef, useState } from "react";
import {
  CheckCircle2,
  FolderOpen,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import { formatBytes, optimizeImageToWebP } from "@/lib/mediaOptimize";
import { checkR2UploadAllowed } from "@/lib/r2Quota";
import { getMediaUrl, uploadMediaToStorage } from "@/lib/storage";

const ACCEPTED_IMAGE_TYPES =
  "image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif";
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export interface PhotoDropzoneProps {
  readonly value: string;
  readonly onChange: (publicUrl: string, kind?: "image" | "video") => void;
  readonly folder: string;
  readonly label?: string;
  readonly helperText?: string;
  readonly previewAlt?: string;
  readonly aspectClass?: string;
  readonly objectFit?: "cover" | "contain";
  readonly maxDimension?: number;
  readonly quality?: number;
  readonly compact?: boolean;
  readonly allowHeroMp4?: boolean;
  readonly mediaKind?: "image" | "video" | null;
  readonly resetValue?: string;
  readonly resetLabel?: string;
  readonly onBeforeReset?: () => Promise<void>;
  readonly onError?: (message: string | null) => void;
  readonly onUploadingChange?: (uploading: boolean) => void;
}

export function PhotoDropzone({
  value,
  onChange,
  folder,
  label,
  helperText,
  previewAlt = "Aperçu de la photo",
  aspectClass = "aspect-[16/10]",
  objectFit = "cover",
  maxDimension = 2048,
  quality = 0.85,
  compact = false,
  allowHeroMp4 = false,
  mediaKind = null,
  resetValue,
  resetLabel = "Retirer",
  onBeforeReset,
  onError,
  onUploadingChange,
}: PhotoDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [optimizationNote, setOptimizationNote] = useState<string | null>(null);

  const reportError = (msg: string | null) => {
    setLocalError(msg);
    onError?.(msg);
  };

  const setUploadingState = (state: boolean) => {
    setIsUploading(state);
    onUploadingChange?.(state);
  };

  const openFilePicker = () => {
    if (isUploading) return;
    inputRef.current?.click();
  };

  const resolvedAccept = allowHeroMp4
    ? `${ACCEPTED_IMAGE_TYPES},video/mp4`
    : ACCEPTED_IMAGE_TYPES;
  const resolvedHelper =
    helperText ??
    (allowHeroMp4
      ? "Photo (WebP auto) ou 1 seule vidéo MP4 · 25 Mo max · Remplace l'ancien fichier sur R2"
      : "JPG, PNG, WebP, AVIF, HEIC · 25 Mo max · Conversion WebP auto");
  const isVideoPreview =
    mediaKind === "video" ||
    /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test((value || "").trim());

  const handleFile = async (file: File | undefined) => {
    if (!file) return;

    const isImage = file.type.startsWith("image/");
    const isMp4 = allowHeroMp4 && file.type === "video/mp4";

    if (!isImage && !isMp4) {
      reportError(
        allowHeroMp4
          ? "Format non pris en charge. Choisissez une image (JPG, PNG, WebP, AVIF, HEIC) ou une vidéo MP4."
          : "Format non pris en charge. Choisissez une image (JPG, PNG, WebP, AVIF, HEIC)."
      );
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      reportError(
        allowHeroMp4
          ? "Fichier trop volumineux (25 Mo maximum)."
          : "Image trop volumineuse (25 Mo maximum)."
      );
      return;
    }

    reportError(null);
    setOptimizationNote(null);
    setUploadingState(true);

    try {
      if (isMp4) {
        const res = await uploadMediaToStorage(file, folder);
        if ("error" in res) {
          reportError(res.error);
          return;
        }
        onChange(res.publicUrl, "video");
        setOptimizationNote(
          `Vidéo MP4 envoyée (${formatBytes(file.size)}) — ancien fond supprimé de R2.`
        );
        return;
      }

      const optimized = await optimizeImageToWebP(file, maxDimension, quality);
      const guard = await checkR2UploadAllowed(optimized.file.size);
      if (!guard.allowed) {
        reportError(guard.reason || "Transfert annulé : quota R2 dépassé.");
        return;
      }

      const res = await uploadMediaToStorage(optimized.file, folder);
      if ("error" in res) {
        reportError(res.error);
        return;
      }

      onChange(res.publicUrl, "image");
      if (optimized.wasConverted) {
        setOptimizationNote(
          `WebP : ${formatBytes(optimized.originalBytes)} → ${formatBytes(optimized.optimizedBytes)}`
        );
      } else {
        setOptimizationNote(`Envoyée (${formatBytes(optimized.optimizedBytes)})`);
      }
    } catch {
      reportError("Impossible de préparer ou d'envoyer ce fichier.");
    } finally {
      setUploadingState(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isUploading) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    void handleFile(file);
  };

  const handleRemove = async () => {
    reportError(null);
    setOptimizationNote(null);
    if (onBeforeReset) {
      setUploadingState(true);
      try {
        await onBeforeReset();
      } catch {
        // Ne bloque pas la remise à défaut locale
      } finally {
        setUploadingState(false);
      }
    }
    onChange(resetValue ?? "", "image");
  };

  const hasPreview = Boolean(value && value.trim().length > 0);
  const canRemove = hasPreview && (resetValue === undefined || value !== resetValue);

  return (
    <div className="space-y-2">
      {label && (
        <span className="block text-[10px] font-semibold tracking-[0.14em] text-cg-ink uppercase">
          {label}
        </span>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={resolvedAccept}
        onChange={(e) => void handleFile(e.target.files?.[0])}
        className="hidden"
      />

      {/* Zone de dépôt glisser-déposer + bouton explicite PC / mobile */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative overflow-hidden border-2 border-dashed transition-colors ${
          isDragging
            ? "border-cg-royale bg-cg-royale/5"
            : "border-cg-shellstone bg-cg-swan/40 hover:border-cg-sapphire"
        }`}
      >
        {hasPreview ? (
          <div className="flex flex-col">
            <div
              className={`relative w-full overflow-hidden ${aspectClass} ${
                objectFit === "contain" ? "bg-cg-swan/70 p-3" : "bg-cg-black/5"
              }`}
            >
              {isVideoPreview ? (
                <video
                  src={getMediaUrl(value)}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="h-full w-full object-cover"
                />
              ) : (
                <img
                  src={getMediaUrl(value)}
                  alt={previewAlt}
                  className={`h-full w-full ${
                    objectFit === "contain" ? "object-contain" : "object-cover"
                  }`}
                />
              )}
              {isUploading && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-cg-black/60 text-cg-white">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span className="text-[11px] font-semibold tracking-[0.12em] uppercase">
                    Envoi en cours…
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-cg-shellstone bg-cg-white p-2.5">
              <button
                type="button"
                onClick={openFilePicker}
                disabled={isUploading}
                className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 bg-cg-royale px-3 text-[11px] font-semibold tracking-[0.1em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire disabled:opacity-60"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Remplacer
              </button>

              {canRemove && (
                <button
                  type="button"
                  onClick={handleRemove}
                  disabled={isUploading}
                  className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 border border-cg-shellstone bg-cg-white px-3 text-[11px] font-semibold text-cg-muted uppercase transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {resetLabel}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div
            className={`flex flex-col items-center justify-center text-center ${
              compact ? "gap-2.5 px-4 py-5" : "gap-3 px-6 py-8"
            }`}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cg-royale/10 text-cg-royale">
              {isUploading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Upload className="h-5 w-5" />
              )}
            </div>

            <div className="space-y-1">
              <p className="text-xs font-semibold text-cg-black">
                {isUploading
                  ? "Optimisation WebP & envoi…"
                  : isDragging
                    ? "Déposez votre photo ici"
                    : "Glissez-déposez une photo ici"}
              </p>
              {!compact && (
                <p className="text-[11px] text-cg-muted">
                  ou utilisez le bouton ci-dessous depuis votre PC ou téléphone
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={openFilePicker}
              disabled={isUploading}
              className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 bg-cg-royale px-4 text-[11px] font-semibold tracking-[0.12em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire disabled:opacity-60"
            >
              <FolderOpen className="h-4 w-4" />
              {allowHeroMp4
                ? "Parcourir photo / vidéo MP4"
                : "Parcourir mes photos / fichiers"}
            </button>

            <p className="text-[10px] text-cg-muted">{resolvedHelper}</p>
          </div>
        )}
      </div>

      {optimizationNote && !localError && (
        <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-800">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          {optimizationNote}
        </p>
      )}

      {localError && (
        <p
          role="alert"
          className="border border-red-300 bg-red-50 px-3 py-2 text-[11px] font-medium text-red-800"
        >
          {localError}
        </p>
      )}
    </div>
  );
}
