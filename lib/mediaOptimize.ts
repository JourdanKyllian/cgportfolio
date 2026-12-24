/**
 * Optimise une image côté client en WebP redimensionnée (qualité éditoriale élevée)
 * avant l'envoi vers Cloudflare R2 afin de préserver le quota gratuit de 10 Go.
 * Les vidéos ne sont pas réencodées dans le navigateur (hébergement YouTube recommandé).
 */
export interface OptimizedMediaResult {
  readonly file: File;
  readonly originalBytes: number;
  readonly optimizedBytes: number;
  readonly wasConverted: boolean;
}

const MAX_DIMENSION = 2048;
const WEBP_QUALITY = 0.85;

export async function optimizeImageToWebP(
  inputFile: File,
  maxDimension: number = MAX_DIMENSION,
  quality: number = WEBP_QUALITY
): Promise<OptimizedMediaResult> {
  if (!inputFile.type.startsWith("image/")) {
    return {
      file: inputFile,
      originalBytes: inputFile.size,
      optimizedBytes: inputFile.size,
      wasConverted: false,
    };
  }

  // Ne pas reconvertir les SVG ou GIF animés
  if (inputFile.type === "image/svg+xml" || inputFile.type === "image/gif") {
    return {
      file: inputFile,
      originalBytes: inputFile.size,
      optimizedBytes: inputFile.size,
      wasConverted: false,
    };
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(inputFile);
    const img = new window.Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      let targetWidth = img.naturalWidth;
      let targetHeight = img.naturalHeight;

      if (targetWidth > maxDimension || targetHeight > maxDimension) {
        const ratio = Math.min(
          maxDimension / targetWidth,
          maxDimension / targetHeight
        );
        targetWidth = Math.round(targetWidth * ratio);
        targetHeight = Math.round(targetHeight * ratio);
      }

      const canvas = document.createElement("canvas");
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext("2d");

      if (!ctx) {
        resolve({
          file: inputFile,
          originalBytes: inputFile.size,
          optimizedBytes: inputFile.size,
          wasConverted: false,
        });
        return;
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= inputFile.size) {
            resolve({
              file: inputFile,
              originalBytes: inputFile.size,
              optimizedBytes: inputFile.size,
              wasConverted: false,
            });
            return;
          }

          const baseName = inputFile.name.replace(/\.[^.]+$/, "") || "photo";
          const webpFile = new File([blob], `${baseName}.webp`, {
            type: "image/webp",
            lastModified: Date.now(),
          });

          resolve({
            file: webpFile,
            originalBytes: inputFile.size,
            optimizedBytes: webpFile.size,
            wasConverted: true,
          });
        },
        "image/webp",
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({
        file: inputFile,
        originalBytes: inputFile.size,
        optimizedBytes: inputFile.size,
        wasConverted: false,
      });
    };

    img.src = objectUrl;
  });
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 o";
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Ko`;
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} Mo`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2).replace(".", ",")} Go`;
}
