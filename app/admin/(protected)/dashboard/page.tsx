"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Camera,
  Edit3,
  Eye,
  EyeOff,
  FolderOpen,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { DEFAULT_PROJECTS } from "@/lib/data/editorial";
import { deleteMediaFromStorage, getMediaUrl } from "@/lib/storage";
import { purgeCache } from "@/app/actions/revalidate";
import { recordAdminActivity } from "@/app/actions/auditLog";
import type { Project } from "@/types";

const PAGE_SIZE = 15;

export default function AdminDashboardPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);

  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 4500);
    return () => clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    if (!deleteTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDeleteTarget(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [deleteTarget]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      if (!isSupabaseConfigured() || !supabase) {
        if (active) {
          setProjects(DEFAULT_PROJECTS);
          setIsLoading(false);
        }
        return;
      }
      const { data, error } = await supabase
        .from("projects")
        .select(
          "*, discipline:discipline_id(id, name, slug), project_media(id, storage_path)"
        )
        .eq("user_id", process.env.NEXT_PUBLIC_PORTFOLIO_USER_ID)
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: false });

      if (!active) return;
      if (!error && data) {
        setProjects(data as unknown as Project[]);
      }
      setIsLoading(false);
    };
    void init();
    return () => {
      active = false;
    };
  }, []);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter === "published" && !p.is_published) return false;
      if (statusFilter === "draft" && p.is_published) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q) ||
        (p.discipline?.name ?? "").toLowerCase().includes(q)
      );
    });
  }, [projects, searchQuery, statusFilter]);

  const displayedProjects = useMemo(
    () => filteredProjects.slice(0, visibleCount),
    [filteredProjects, visibleCount]
  );

  const hasMore = visibleCount < filteredProjects.length;

  useEffect(() => {
    if (!hasMore || !loadMoreRef.current) return;
    const target = loadMoreRef.current;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => prev + PAGE_SIZE);
        }
      },
      { rootMargin: "120px" }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, filteredProjects.length]);

  const togglePublish = async (project: Project) => {
    const nextState = !project.is_published;
    if (!isSupabaseConfigured() || !supabase) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === project.id ? { ...p, is_published: nextState } : p
        )
      );
      setFeedback({
        text: nextState
          ? "Reportage publié (aperçu local)."
          : "Reportage masqué (aperçu local).",
        type: "success",
      });
      return;
    }
    const { error } = await supabase
      .from("projects")
      .update({ is_published: nextState, updated_at: new Date().toISOString() })
      .eq("id", project.id);

    if (!error) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === project.id ? { ...p, is_published: nextState } : p
        )
      );
      await purgeCache(project.slug);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    if (!isSupabaseConfigured() || !supabase) {
      setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setFeedback({
        text: `Reportage « ${deleteTarget.title} » supprimé (aperçu local).`,
        type: "success",
      });
      setDeleteTarget(null);
      return;
    }

    setIsDeleting(true);

    const mediaPaths = (deleteTarget.project_media ?? [])
      .map((m) => m.storage_path)
      .filter(Boolean);

    for (const path of mediaPaths) {
      await deleteMediaFromStorage(path);
    }

    const { error } = await supabase
      .from("projects")
      .delete()
      .eq("id", deleteTarget.id);

    if (!error) {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      void recordAdminActivity(
        {
          actor: "Studio",
          action: "Suppression",
          entity_type: "Reportage",
          entity_label: deleteTarget.title,
        },
        session?.access_token
      );
      setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setFeedback({
        text: `Reportage « ${deleteTarget.title} » supprimé.`,
        type: "success",
      });
      await purgeCache(deleteTarget.slug);
    }

    setIsDeleting(false);
    setDeleteTarget(null);
  };

  return (
    <div className="w-full space-y-5">
      {/* En-tête compact pleine largeur */}
      <header className="flex flex-col justify-between gap-3 border-b border-cg-shellstone pb-4 lg:flex-row lg:items-end">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-cg-sapphire uppercase">
            Portfolio Éditorial
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-3">
            <h1 className="text-2xl font-semibold text-cg-black sm:text-3xl">
              Reportages
            </h1>
            <span className="text-xs font-medium text-cg-muted tabular-nums">
              {projects.length} reportage{projects.length > 1 ? "s" : ""}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-cg-muted" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="Rechercher un reportage…"
              aria-label="Rechercher un reportage"
              className="h-9 w-full border border-cg-shellstone bg-cg-white pr-3 pl-9 text-xs text-cg-ink placeholder:text-cg-muted/70 focus:border-cg-royale focus:outline-none"
            />
          </div>

          <div className="inline-flex border border-cg-shellstone bg-cg-white p-0.5">
            {(
              [
                { id: "all", label: "Tous" },
                { id: "published", label: "Publiés" },
                { id: "draft", label: "Brouillons" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id);
                  setVisibleCount(PAGE_SIZE);
                }}
                className={`h-8 px-3 text-[11px] font-semibold tracking-[0.1em] uppercase transition-colors ${
                  statusFilter === tab.id
                    ? "bg-cg-royale text-cg-white"
                    : "text-cg-muted hover:text-cg-black"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <Link
            href="/admin/dashboard/projet/nouveau"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 bg-cg-royale px-4 text-xs font-semibold tracking-[0.12em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire"
          >
            <Plus className="h-4 w-4" />
            Ajouter
          </Link>
        </div>
      </header>

      {feedback && (
        <div
          className={`flex items-center justify-between border px-4 py-2 text-xs font-medium ${
            feedback.type === "success"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-red-300 bg-red-50 text-red-800"
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Grille compacte pleine largeur */}
      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse border border-cg-shellstone bg-cg-white p-4"
            />
          ))}
        </div>
      ) : displayedProjects.length === 0 ? (
        <div className="border border-cg-shellstone bg-cg-white px-6 py-12 text-center">
          <FolderOpen className="mx-auto h-6 w-6 text-cg-muted/50" />
          <p className="mt-2 text-xs text-cg-muted">
            Aucun reportage trouvé.
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {displayedProjects.map((project) => {
              const mediaCount = project.project_media?.length ?? 0;
              return (
                <div
                  key={project.id}
                  className="flex flex-col justify-between gap-3 border border-cg-shellstone bg-cg-white p-3.5 transition-colors hover:border-cg-sapphire"
                >
                  <div className="flex items-start gap-3">
                    <div className="h-16 w-22 shrink-0 overflow-hidden bg-cg-black">
                      {project.cover_url && (
                        <img
                          src={getMediaUrl(project.cover_url)}
                          alt={project.title}
                          className="h-full w-full object-cover grayscale"
                        />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {project.discipline?.name && (
                          <span className="bg-cg-swan px-1.5 py-0.5 text-[9px] font-semibold tracking-[0.12em] text-cg-sapphire uppercase">
                            {project.discipline.name}
                          </span>
                        )}
                        {project.is_featured && (
                          <span className="inline-flex items-center gap-0.5 bg-cg-quicksand/25 px-1.5 py-0.5 text-[9px] font-semibold text-cg-black uppercase">
                            <Star className="h-2.5 w-2.5" />
                            Une
                          </span>
                        )}
                        <span
                          className={`px-1.5 py-0.5 text-[9px] font-semibold uppercase ${
                            project.is_published
                              ? "bg-emerald-50 text-emerald-800"
                              : "bg-cg-shellstone/50 text-cg-muted"
                          }`}
                        >
                          {project.is_published ? "Publié" : "Brouillon"}
                        </span>
                      </div>

                      <h2 className="mt-1 truncate text-sm font-semibold text-cg-black">
                        {project.title}
                      </h2>
                      <p className="mt-0.5 flex items-center gap-2.5 truncate text-[11px] text-cg-muted">
                        <span className="truncate">
                          {project.location || "Lieu non précisé"}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 tabular-nums">
                          <Camera className="h-3 w-3" />
                          {mediaCount}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-1.5 border-t border-cg-shellstone/60 pt-2.5">
                    <button
                      type="button"
                      onClick={() => void togglePublish(project)}
                      title={project.is_published ? "Passer en brouillon" : "Publier"}
                      className="inline-flex h-8 items-center gap-1 border border-cg-shellstone bg-cg-white px-2.5 text-[10px] font-semibold text-cg-ink uppercase transition-colors hover:border-cg-royale hover:bg-cg-royale hover:text-cg-white"
                    >
                      {project.is_published ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" /> Masquer
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" /> Publier
                        </>
                      )}
                    </button>

                    <Link
                      href={`/admin/dashboard/projet/${project.id}`}
                      className="inline-flex h-8 items-center gap-1 bg-cg-royale px-3 text-[10px] font-semibold text-cg-white uppercase transition-colors hover:bg-cg-sapphire"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Éditer
                    </Link>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(project)}
                      aria-label={`Supprimer ${project.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center border border-red-200 bg-cg-white text-red-700 transition-colors hover:border-red-700 hover:bg-red-700 hover:text-cg-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {hasMore && (
            <div ref={loadMoreRef} className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="inline-flex h-9 items-center border border-cg-shellstone bg-cg-white px-5 text-[11px] font-semibold tracking-[0.12em] text-cg-royale uppercase transition-colors hover:border-cg-royale hover:bg-cg-royale hover:text-cg-white"
              >
                Charger la suite ({filteredProjects.length - visibleCount}{" "}
                restant{filteredProjects.length - visibleCount > 1 ? "s" : ""})
              </button>
            </div>
          )}
        </>
      )}

      {/* Modale de confirmation de suppression */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-cg-black/60 p-4 backdrop-blur-[1px]"
          onClick={() => setDeleteTarget(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md border border-cg-shellstone bg-cg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-cg-shellstone bg-cg-royale px-5 py-3.5 text-cg-white">
              <h3 className="text-xs font-semibold tracking-[0.16em] uppercase">
                Supprimer ce reportage ?
              </h3>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                aria-label="Fermer"
                className="inline-flex h-7 w-7 items-center justify-center text-cg-white/80 transition-colors hover:text-cg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5">
              <p className="text-xs leading-relaxed text-cg-muted">
                Le reportage <strong>{deleteTarget.title}</strong> ainsi que ses{" "}
                {deleteTarget.project_media?.length ?? 0} médias associés seront
                définitivement supprimés.
              </p>
              <div className="mt-5 flex justify-end gap-2 border-t border-cg-shellstone pt-4">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="h-9 border border-cg-shellstone px-4 text-xs font-semibold text-cg-ink uppercase transition-colors hover:border-cg-black"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => void confirmDelete()}
                  className="h-9 bg-red-700 px-4 text-xs font-semibold text-cg-white uppercase transition-colors hover:bg-red-800 disabled:opacity-60"
                >
                  {isDeleting ? "Suppression…" : "Supprimer"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
