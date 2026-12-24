"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Calendar, Camera, MapPin, Search } from "lucide-react";
import type { Discipline, Project } from "@/types";
import { getMediaUrl } from "@/lib/storage";

interface GaleriesClientProps {
  readonly disciplines: readonly Discipline[];
  readonly projects: readonly Project[];
  readonly initialDisciplineSlug: string;
}

export function GaleriesClient({
  disciplines,
  projects,
  initialDisciplineSlug,
}: GaleriesClientProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>(initialDisciplineSlug);
  const [query, setQuery] = useState("");

  const sortedProjects = useMemo(
    () =>
      [...projects].sort((a, b) => {
        const timeA = a.created_at ? Date.parse(a.created_at) : 0;
        const timeB = b.created_at ? Date.parse(b.created_at) : 0;
        return timeB - timeA;
      }),
    [projects]
  );

  const featuredProject = sortedProjects[0] ?? null;
  const showFeatured = Boolean(
    featuredProject && selectedSlug === "tous" && !query.trim()
  );

  const filteredProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sortedProjects.filter((project) => {
      if (showFeatured && featuredProject && project.slug === featuredProject.slug) {
        return false;
      }
      const matchesDiscipline =
        selectedSlug === "tous" || project.discipline?.slug === selectedSlug;
      if (!matchesDiscipline) return false;
      if (!q) return true;
      return (
        project.title.toLowerCase().includes(q) ||
        project.location.toLowerCase().includes(q) ||
        project.summary.toLowerCase().includes(q) ||
        (project.discipline?.name ?? "").toLowerCase().includes(q)
      );
    });
  }, [sortedProjects, showFeatured, featuredProject, selectedSlug, query]);

  return (
    <div className="pt-20">
      {/* En-tête éditorial concis */}
      <section className="bg-cg-swan pt-10 pb-8 sm:pt-12 sm:pb-10">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.22em] text-cg-royale uppercase">
                Portfolio Éditorial
              </p>
              <h1 className="mt-2 text-3xl font-semibold text-cg-black sm:text-4xl">
                Reportages &amp; Séries Équestres
              </h1>
            </div>
            <p className="max-w-xl text-sm leading-relaxed text-cg-muted">
              Une sélection de concours, reportages d&apos;élevages et portraits
              réalisés sur le terrain.
            </p>
          </div>
        </div>
      </section>

      {/* Barre de recherche et filtres collée sous la navbar */}
      <div className="sticky top-20 z-30 border-y border-cg-shellstone bg-cg-swan/95 py-3.5 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:px-10">
          <div className="relative w-full max-w-md">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-cg-muted"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un concours, un lieu, une discipline…"
              aria-label="Rechercher dans le portfolio"
              className="h-10 w-full border border-cg-shellstone bg-cg-white pr-4 pl-10 text-sm text-cg-ink placeholder:text-cg-muted/70 focus:border-cg-royale focus:outline-none"
            />
          </div>

          <div
            role="group"
            aria-label="Filtrer par discipline"
            className="flex flex-wrap gap-2"
          >
            <button
              type="button"
              onClick={() => setSelectedSlug("tous")}
              className={`h-9 px-3.5 text-xs font-semibold tracking-[0.12em] uppercase transition-colors duration-200 ${
                selectedSlug === "tous"
                  ? "bg-cg-royale text-cg-white"
                  : "border border-cg-shellstone bg-cg-white text-cg-ink hover:border-cg-royale hover:bg-cg-royale hover:text-cg-white"
              }`}
            >
              Tous
            </button>
            {disciplines.map((disc) => (
              <button
                key={disc.slug}
                type="button"
                onClick={() => setSelectedSlug(disc.slug)}
                className={`h-9 px-3.5 text-xs font-semibold tracking-[0.12em] uppercase transition-colors duration-200 ${
                  selectedSlug === disc.slug
                    ? "bg-cg-royale text-cg-white"
                    : "border border-cg-shellstone bg-cg-white text-cg-ink hover:border-cg-royale hover:bg-cg-royale hover:text-cg-white"
                }`}
              >
                {disc.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Reportage mis en avant (toujours le plus récent) */}
      {showFeatured && featuredProject && (
        <section className="border-t border-cg-shellstone/80 bg-cg-white py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <div className="grid gap-8 border border-cg-shellstone bg-cg-swan/50 lg:grid-cols-12">
              <div className="relative aspect-[16/10] overflow-hidden bg-cg-black lg:col-span-7 lg:aspect-auto">
                <img
                  src={getMediaUrl(featuredProject.cover_url)}
                  alt={featuredProject.title}
                  className="h-full w-full object-cover grayscale contrast-105"
                />
                <span className="absolute top-4 left-4 bg-cg-black/85 px-3 py-1 text-[10px] font-semibold tracking-[0.18em] text-cg-quicksand uppercase">
                  Reportage à la une
                </span>
              </div>

              <div className="flex flex-col justify-between p-7 sm:p-10 lg:col-span-5">
                <div>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-cg-muted">
                    {featuredProject.discipline?.name && (
                      <span className="font-semibold tracking-[0.14em] text-cg-sapphire uppercase">
                        {featuredProject.discipline.name}
                      </span>
                    )}
                    {featuredProject.location && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5" />
                        {featuredProject.location}
                      </span>
                    )}
                    {featuredProject.event_date && (
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Calendar className="h-3.5 w-3.5" />
                        {featuredProject.event_date}
                      </span>
                    )}
                  </div>

                  <h2 className="mt-4 text-2xl font-semibold text-cg-black sm:text-3xl">
                    {featuredProject.title}
                  </h2>

                  <p className="mt-4 text-sm leading-relaxed text-cg-muted">
                    {featuredProject.summary}
                  </p>
                </div>

                <div className="mt-8 flex items-center justify-between border-t border-cg-shellstone pt-5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-cg-muted tabular-nums">
                    <Camera className="h-3.5 w-3.5 text-cg-quicksand" />
                    {featuredProject.project_media?.length ?? 0} médias
                  </span>
                  <Link
                    href={`/galeries/${featuredProject.slug}`}
                    className="inline-flex items-center gap-2 bg-cg-royale px-5 py-3 text-xs font-semibold tracking-[0.12em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire"
                  >
                    Découvrir la série
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Grille des reportages */}
      {(filteredProjects.length > 0 || !showFeatured) && (
        <section className="border-t border-cg-shellstone/80 bg-cg-swan py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          {filteredProjects.length === 0 ? (
            <div className="border border-cg-shellstone bg-cg-white p-12 text-center">
              <p className="text-base font-medium text-cg-black">
                Aucun reportage ne correspond à votre recherche.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedSlug("tous");
                  setQuery("");
                }}
                className="mt-5 inline-flex h-10 items-center bg-cg-royale px-5 text-xs font-semibold tracking-[0.12em] text-cg-white uppercase hover:bg-cg-sapphire"
              >
                Réinitialiser les filtres
              </button>
            </div>
          ) : (
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {filteredProjects.map((project) => {
                const count = project.project_media?.length ?? 0;
                return (
                  <Link
                    key={project.slug}
                    href={`/galeries/${project.slug}`}
                    className="group flex flex-col border border-cg-shellstone bg-cg-white transition-colors duration-200 hover:border-cg-sapphire"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-cg-black">
                      <img
                        src={getMediaUrl(project.cover_url)}
                        alt={project.title}
                        className="h-full w-full object-cover grayscale contrast-105 transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                      />
                      {project.discipline?.name && (
                        <span className="absolute top-3 left-3 bg-cg-black/85 px-2.5 py-1 text-[10px] font-semibold tracking-[0.16em] text-cg-quicksand uppercase">
                          {project.discipline.name}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-cg-muted">
                          {project.location && <span>{project.location}</span>}
                          {project.event_date && (
                            <span className="tabular-nums">• {project.event_date}</span>
                          )}
                        </div>
                        <h3 className="mt-2 text-lg font-semibold text-cg-black group-hover:text-cg-royale">
                          {project.title}
                        </h3>
                        {project.summary && (
                          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-cg-muted">
                            {project.summary}
                          </p>
                        )}
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-cg-shellstone/60 pt-4 text-xs">
                        <span className="inline-flex items-center gap-1.5 text-cg-muted tabular-nums">
                          <Camera className="h-3.5 w-3.5 text-cg-quicksand" />
                          {count} {count > 1 ? "médias" : "média"}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold tracking-[0.12em] text-cg-royale uppercase group-hover:text-cg-sapphire">
                          Voir
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
        </section>
      )}
    </div>
  );
}
