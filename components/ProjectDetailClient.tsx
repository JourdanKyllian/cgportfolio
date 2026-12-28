"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Camera,
  ChevronLeft,
  ChevronRight,
  Expand,
  MapPin,
  X,
} from "lucide-react";
import { sanitizeHtml } from "@/lib/sanitizeHtml";
import type { Project, ProjectMedia } from "@/types";
import { getMediaUrl, getYoutubeEmbedUrl } from "@/lib/storage";

interface ProjectDetailClientProps {
  readonly project: Project;
}

export function ProjectDetailClient({ project }: ProjectDetailClientProps) {
  const sectionMedia: ProjectMedia[] = (() => {
    const sections = [...(project.project_sections ?? [])].sort(
      (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
    );
    const items: ProjectMedia[] = [];
    for (const sec of sections) {
      if (sec.youtube_url?.trim()) {
        items.push({
          id: -sec.id,
          section_id: sec.id,
          media_type: "video",
          storage_path: "",
          public_url: sec.youtube_url.trim(),
          caption: sec.title,
          alt_text: sec.title || project.title,
          display_order: sec.display_order,
        });
      }
      const imgs = [...(sec.project_media ?? [])].sort(
        (a, b) =>
          (a.display_order ?? a.ordre ?? 0) - (b.display_order ?? b.ordre ?? 0)
      );
      items.push(...imgs);
    }
    return items;
  })();

  const mediaList: ProjectMedia[] =
    sectionMedia.length > 0
      ? sectionMedia
      : project.project_media && project.project_media.length > 0
        ? project.project_media
        : project.cover_url
          ? [
              {
                id: 0,
                project_id: project.id,
                media_type: "image",
                storage_path: "",
                public_url: project.cover_url,
                caption: project.title,
                alt_text: project.title,
                ordre: 1,
                display_order: 1,
              },
            ]
          : [];

  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const activeMedia =
    activeIndex !== null && mediaList[activeIndex] ? mediaList[activeIndex] : null;

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveIndex(null);
      } else if (event.key === "ArrowRight") {
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % mediaList.length
        );
      } else if (event.key === "ArrowLeft") {
        setActiveIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + mediaList.length) % mediaList.length
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, mediaList.length]);

  return (
    <div className="pt-20">
      {/* En-tête du reportage */}
      <section className="border-b border-cg-shellstone bg-cg-swan py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <Link
            href="/galeries"
            className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-cg-royale uppercase transition-colors hover:text-cg-sapphire"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Retour au portfolio
          </Link>

          <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <div className="flex flex-wrap items-center gap-4 text-xs text-cg-muted">
                {project.discipline?.name && (
                  <span className="bg-cg-black px-2.5 py-1 text-[10px] font-semibold tracking-[0.16em] text-cg-quicksand uppercase">
                    {project.discipline.name}
                  </span>
                )}
                {project.location && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-cg-sapphire" />
                    {project.location}
                  </span>
                )}
                {project.event_date && (
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Calendar className="h-3.5 w-3.5 text-cg-sapphire" />
                    {project.event_date}
                  </span>
                )}
              </div>

              <h1 className="mt-4 text-3xl font-semibold text-cg-black sm:text-5xl">
                {project.title}
              </h1>

              {project.summary && (
                <p className="mt-5 max-w-2xl text-base leading-relaxed text-cg-muted">
                  {project.summary}
                </p>
              )}
            </div>

            <div className="flex flex-col items-start gap-3 lg:col-span-4 lg:items-end">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-cg-ink tabular-nums">
                <Camera className="h-4 w-4 text-cg-quicksand" />
                {mediaList.length} {mediaList.length > 1 ? "clichés" : "cliché"} dans cette série
              </span>
              <Link
                href={`/contact?item=${encodeURIComponent(project.title)}`}
                className="inline-flex h-11 items-center justify-center bg-cg-royale px-6 text-xs font-semibold tracking-[0.14em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire"
              >
                Demander un reportage similaire
              </Link>
            </div>
          </div>

          {project.description && (
            <div
              className="mt-10 max-w-3xl space-y-4 border-t border-cg-shellstone pt-8 text-sm leading-relaxed text-cg-ink"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(project.description) }}
            />
          )}
        </div>
      </section>

      {/* Grille éditoriale des photos du reportage */}
      <section className="bg-cg-white py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="grid gap-6 md:grid-cols-2">
            {mediaList.map((item, idx) => (
              <figure
                key={`${item.id}-${idx}`}
                className="group border border-cg-shellstone bg-cg-swan/40"
              >
                {item.media_type === "video" ? (
                  <div className="aspect-video bg-cg-black">
                    {getYoutubeEmbedUrl(item.public_url) ? (
                      <iframe
                        src={getYoutubeEmbedUrl(item.public_url)!}
                        title={item.caption || project.title}
                        loading="lazy"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="h-full w-full border-0"
                      />
                    ) : (
                      <video
                        src={getMediaUrl(item.public_url)}
                        controls
                        playsInline
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Agrandir : ${item.caption || project.title}`}
                    className="relative block aspect-[4/3] w-full overflow-hidden bg-cg-black text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cg-royale"
                  >
                    <img
                      src={getMediaUrl(item.public_url)}
                      alt={item.alt_text || item.caption || project.title}
                      className="h-full w-full object-cover grayscale contrast-105 transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                    />
                    <span className="absolute right-3 bottom-3 inline-flex h-9 w-9 items-center justify-center bg-cg-black/80 text-cg-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                      <Expand className="h-4 w-4" />
                    </span>
                  </button>
                )}

                {item.caption && (
                  <figcaption className="flex items-center justify-between border-t border-cg-shellstone/60 px-4 py-3 text-xs text-cg-muted">
                    <span>{item.caption}</span>
                    <span className="tabular-nums text-cg-ink/50">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Lightbox sobre et contrastée (fond Black, zéro blanc aveuglant) */}
      {activeMedia && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeMedia.caption || project.title}
          className="fixed inset-0 z-50 flex flex-col justify-between bg-cg-black/95 p-4 text-cg-white backdrop-blur-sm sm:p-8"
        >
          <div className="flex items-center justify-between border-b border-cg-white/15 pb-4">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-[0.2em] text-cg-quicksand uppercase">
                {project.discipline?.name ?? "Portfolio"} — {project.title}
              </p>
              {activeMedia.caption && (
                <p className="mt-1 truncate text-sm text-cg-white/85">
                  {activeMedia.caption}
                </p>
              )}
            </div>

            <div className="flex items-center gap-4">
              <span className="text-xs text-cg-white/60 tabular-nums">
                {(activeIndex ?? 0) + 1} / {mediaList.length}
              </span>
              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                aria-label="Fermer la lightbox"
                className="inline-flex h-10 w-10 items-center justify-center border border-cg-white/25 text-cg-white transition-colors hover:border-cg-white hover:bg-cg-white hover:text-cg-black"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="relative flex flex-1 items-center justify-center py-6">
            {mediaList.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) =>
                    prev === null
                      ? 0
                      : (prev - 1 + mediaList.length) % mediaList.length
                  )
                }
                aria-label="Photo précédente"
                className="absolute left-0 z-10 inline-flex h-11 w-11 items-center justify-center border border-cg-white/25 bg-cg-black/70 text-cg-white transition-colors hover:border-cg-white hover:bg-cg-white hover:text-cg-black sm:left-2"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <img
              src={getMediaUrl(activeMedia.public_url)}
              alt={activeMedia.alt_text || activeMedia.caption || project.title}
              className="max-h-[76vh] max-w-full object-contain grayscale contrast-105"
            />

            {mediaList.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) =>
                    prev === null ? 0 : (prev + 1) % mediaList.length
                  )
                }
                aria-label="Photo suivante"
                className="absolute right-0 z-10 inline-flex h-11 w-11 items-center justify-center border border-cg-white/25 bg-cg-black/70 text-cg-white transition-colors hover:border-cg-white hover:bg-cg-white hover:text-cg-black sm:right-2"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>

          <div className="border-t border-cg-white/15 pt-3 text-center text-[11px] tracking-[0.16em] text-cg-white/50 uppercase">
            Utilisez les flèches du clavier pour naviguer • Échap pour fermer
          </div>
        </div>
      )}
    </div>
  );
}
