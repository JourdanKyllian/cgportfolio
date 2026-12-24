"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Edit3, FolderOpen, Plus, Search, Trash2, X } from "lucide-react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { DEFAULT_DISCIPLINES } from "@/lib/data/editorial";
import { purgeCache } from "@/app/actions/revalidate";
import type { Discipline } from "@/types";

const PAGE_SIZE = 15;

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function AdminDisciplinesPage() {
  const [disciplines, setDisciplines] = useState<Discipline[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Modale création / édition
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);

  const [feedback, setFeedback] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  // Effacement automatique des messages après 4,5 secondes
  useEffect(() => {
    if (!modalError) return;
    const timer = setTimeout(() => setModalError(null), 4500);
    return () => clearTimeout(timer);
  }, [modalError]);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 4500);
    return () => clearTimeout(timer);
  }, [feedback]);

  const load = async () => {
    if (!supabase) return;
    const { data } = await supabase
      .from("disciplines")
      .select("*, projects(id)")
      .eq("user_id", process.env.NEXT_PUBLIC_PORTFOLIO_USER_ID)
      .order("display_order", { ascending: true })
      .order("name", { ascending: true });

    if (data) setDisciplines(data as unknown as Discipline[]);
    setIsLoading(false);
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      if (!isSupabaseConfigured() || !supabase) {
        if (active) {
          setDisciplines(DEFAULT_DISCIPLINES);
          setIsLoading(false);
        }
        return;
      }
      const { data } = await supabase
        .from("disciplines")
        .select("*, projects(id)")
        .eq("user_id", process.env.NEXT_PUBLIC_PORTFOLIO_USER_ID)
        .order("display_order", { ascending: true })
        .order("name", { ascending: true });

      if (!active) return;
      if (data) setDisciplines(data as unknown as Discipline[]);
      setIsLoading(false);
    };
    void init();
    return () => {
      active = false;
    };
  }, []);

  // Fermeture de la modale via Échap
  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsModalOpen(false);
        setEditingId(null);
        setName("");
        setSlug("");
        setModalError(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isModalOpen]);

  const filteredDisciplines = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return disciplines;
    return disciplines.filter(
      (d) =>
        d.name.toLowerCase().includes(q) || d.slug.toLowerCase().includes(q)
    );
  }, [disciplines, searchQuery]);

  const displayedDisciplines = useMemo(
    () => filteredDisciplines.slice(0, visibleCount),
    [filteredDisciplines, visibleCount]
  );

  const hasMore = visibleCount < filteredDisciplines.length;

  // Chargement progressif 15 par 15 au scroll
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
  }, [hasMore, filteredDisciplines.length]);

  const openCreateModal = () => {
    setEditingId(null);
    setName("");
    setSlug("");
    setModalError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (disc: Discipline) => {
    setEditingId(disc.id);
    setName(disc.name);
    setSlug(disc.slug);
    setModalError(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setName("");
    setSlug("");
    setModalError(null);
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setName(val);
    setSlug(slugify(val));
    setModalError(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;

    setFeedback(null);
    setModalError(null);
    const rawSlug = slug.trim();
    if (rawSlug && (rawSlug.startsWith("-") || rawSlug.endsWith("-"))) {
      setModalError(
        "Le slug ne peut pas commencer ni finir par un trait d'union (-)."
      );
      return;
    }

    const finalSlug = slugify(rawSlug || trimmedName);

    if (!isSupabaseConfigured() || !supabase) {
      const duplicate = disciplines.some(
        (d) =>
          d.id !== editingId &&
          (d.name.toLowerCase() === trimmedName.toLowerCase() ||
            d.slug.toLowerCase() === finalSlug.toLowerCase())
      );
      if (duplicate) {
        setModalError("Cette catégorie (nom ou slug) existe déjà.");
        return;
      }

      if (editingId) {
        setDisciplines((prev) =>
          prev.map((d) =>
            d.id === editingId ? { ...d, name: trimmedName, slug: finalSlug } : d
          )
        );
        setFeedback({ text: "Catégorie mise à jour (aperçu local).", type: "success" });
      } else {
        const newItem: Discipline = {
          id: Date.now(),
          user_id: "local",
          name: trimmedName,
          slug: finalSlug,
          display_order: disciplines.length + 1,
          created_at: new Date().toISOString(),
          projects: [],
        };
        setDisciplines((prev) => [...prev, newItem]);
        setFeedback({ text: "Catégorie ajoutée (aperçu local).", type: "success" });
      }
      closeModal();
      return;
    }

    const userId = process.env.NEXT_PUBLIC_PORTFOLIO_USER_ID;
    if (!userId) return;

    if (editingId) {
      const { error } = await supabase
        .from("disciplines")
        .update({ name: trimmedName, slug: finalSlug })
        .eq("id", editingId);
      if (error) {
        setModalError(error.message);
        return;
      }
      setFeedback({ text: "Catégorie mise à jour.", type: "success" });
    } else {
      const { error } = await supabase.from("disciplines").insert([
        {
          user_id: userId,
          name: trimmedName,
          slug: finalSlug,
          display_order: disciplines.length + 1,
        },
      ]);
      if (error) {
        setModalError(error.message);
        return;
      }
      setFeedback({ text: "Catégorie ajoutée.", type: "success" });
    }

    closeModal();
    await purgeCache();
    await load();
  };

  const handleDelete = async (disc: Discipline) => {
    const count = disc.projects?.length ?? 0;
    if (count > 0) {
      setFeedback({
        text: `Impossible de supprimer « ${disc.name} » : ${count} reportage(s) y sont rattachés.`,
        type: "error",
      });
      return;
    }

    if (!isSupabaseConfigured() || !supabase) {
      setDisciplines((prev) => prev.filter((d) => d.id !== disc.id));
      setFeedback({
        text: `Catégorie « ${disc.name} » supprimée (aperçu local).`,
        type: "success",
      });
      return;
    }

    await supabase.from("disciplines").delete().eq("id", disc.id);
    setFeedback({ text: `Catégorie « ${disc.name} » supprimée.`, type: "success" });
    await purgeCache();
    await load();
  };

  const totalReports = useMemo(
    () => disciplines.reduce((acc, d) => acc + (d.projects?.length ?? 0), 0),
    [disciplines]
  );

  const editingTarget = editingId
    ? disciplines.find((d) => d.id === editingId)
    : null;

  return (
    <div className="w-full space-y-5">
      {/* En-tête compact pleine largeur */}
      <header className="flex flex-col justify-between gap-3 border-b border-cg-shellstone pb-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-cg-sapphire uppercase">
            Taxonomie
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-3">
            <h1 className="text-2xl font-semibold text-cg-black sm:text-3xl">
              Catégories
            </h1>
            <span className="text-xs font-medium text-cg-muted tabular-nums">
              {disciplines.length} catégorie{disciplines.length > 1 ? "s" : ""} •{" "}
              {totalReports} reportage{totalReports > 1 ? "s" : ""}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-cg-muted"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="Rechercher une catégorie…"
              aria-label="Rechercher une catégorie"
              className="h-9 w-full border border-cg-shellstone bg-cg-white pr-3 pl-9 text-xs text-cg-ink placeholder:text-cg-muted/70 focus:border-cg-royale focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 bg-cg-royale px-4 text-xs font-semibold tracking-[0.12em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire"
          >
            <Plus className="h-4 w-4" />
            Ajouter
          </button>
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

      {/* Grille pleine largeur 3 colonnes sur grand écran */}
      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-20 animate-pulse border border-cg-shellstone bg-cg-white p-4"
            />
          ))}
        </div>
      ) : displayedDisciplines.length === 0 ? (
        <div className="border border-cg-shellstone bg-cg-white px-6 py-12 text-center">
          <FolderOpen className="mx-auto h-6 w-6 text-cg-muted/50" />
          <p className="mt-2 text-xs text-cg-muted">
            {searchQuery.trim()
              ? "Aucune catégorie ne correspond à votre recherche."
              : "Aucune catégorie créée pour le moment."}
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {displayedDisciplines.map((disc) => {
              const count = disc.projects?.length ?? 0;
              return (
                <div
                  key={disc.id}
                  className="flex items-center justify-between gap-3 border border-cg-shellstone bg-cg-white p-4 transition-colors hover:border-cg-sapphire"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-cg-black">
                        {disc.name}
                      </p>
                      <span className="shrink-0 bg-cg-swan px-2 py-0.5 text-[10px] font-semibold text-cg-royale tabular-nums">
                        {count} {count > 1 ? "reportages" : "reportage"}
                      </span>
                    </div>
                    <p className="mt-1 truncate font-mono text-[11px] text-cg-muted">
                      /{disc.slug}
                    </p>
                  </div>

                  <div className="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      title="Modifier"
                      onClick={() => openEditModal(disc)}
                      className="inline-flex h-8 w-8 items-center justify-center border border-cg-shellstone bg-cg-white text-cg-ink transition-colors hover:border-cg-royale hover:bg-cg-royale hover:text-cg-white"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Supprimer"
                      onClick={() => void handleDelete(disc)}
                      className="inline-flex h-8 w-8 items-center justify-center border border-red-200 bg-cg-white text-red-700 transition-colors hover:border-red-700 hover:bg-red-700 hover:text-cg-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Chargement progressif 15 par 15 (sans pagination) */}
          {hasMore && (
            <div ref={loadMoreRef} className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="inline-flex h-9 items-center border border-cg-shellstone bg-cg-white px-5 text-[11px] font-semibold tracking-[0.12em] text-cg-royale uppercase transition-colors hover:border-cg-royale hover:bg-cg-royale hover:text-cg-white"
              >
                Charger la suite ({filteredDisciplines.length - visibleCount}{" "}
                restante{filteredDisciplines.length - visibleCount > 1 ? "s" : ""})
              </button>
            </div>
          )}
        </>
      )}

      {/* Modale Création / Édition (fermable au clic extérieur, croix ou Échap) */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-cg-black/60 p-4 backdrop-blur-[1px]"
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="category-modal-title"
        >
          <div
            className="w-full max-w-md border border-cg-shellstone bg-cg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-cg-shellstone bg-cg-royale px-5 py-3.5 text-cg-white">
              <h2
                id="category-modal-title"
                className="text-xs font-semibold tracking-[0.16em] uppercase"
              >
                {editingTarget
                  ? `Modifier « ${editingTarget.name} »`
                  : "Nouvelle catégorie"}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Fermer"
                className="inline-flex h-7 w-7 items-center justify-center text-cg-white/80 transition-colors hover:text-cg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 p-5">
              {modalError && (
                <div className="flex items-start justify-between gap-2 border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                  <span>{modalError}</span>
                  <button
                    type="button"
                    onClick={() => setModalError(null)}
                    aria-label="Fermer le message"
                    className="shrink-0 text-red-700 hover:text-red-900"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <div>
                <label className="block text-[10px] font-semibold tracking-[0.14em] text-cg-ink uppercase">
                  Nom de la catégorie *
                </label>
                <input
                  required
                  autoFocus
                  type="text"
                  value={name}
                  onChange={handleNameChange}
                  placeholder="CSO, Dressage, Mariage, Hockey…"
                  className="mt-1.5 h-10 w-full border border-cg-shellstone bg-cg-swan/40 px-3 text-sm text-cg-black focus:border-cg-royale focus:bg-cg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold tracking-[0.14em] text-cg-ink uppercase">
                  Slug généré (URL)
                </label>
                <div className="mt-1.5 flex h-10 items-center border border-cg-shellstone bg-cg-swan/40 px-3 focus-within:border-cg-royale focus-within:bg-cg-white">
                  <span className="text-xs text-cg-muted">/</span>
                  <input
                    required
                    type="text"
                    value={slug}
                    onChange={(e) => {
                      setModalError(null);
                      setSlug(
                        e.target.value
                          .toLowerCase()
                          .normalize("NFD")
                          .replace(/[\u0300-\u036f]/g, "")
                          .replace(/\s+/g, "-")
                          .replace(/[^a-z0-9-]/g, "")
                          .replace(/-{2,}/g, "-")
                          .replace(/^-+/, "")
                      );
                    }}
                    placeholder="horse-ball"
                    className="w-full bg-transparent text-xs font-medium text-cg-ink focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-cg-shellstone pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="h-9 border border-cg-shellstone px-4 text-xs font-semibold text-cg-ink uppercase transition-colors hover:border-cg-black"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="inline-flex h-9 items-center gap-1.5 bg-cg-royale px-5 text-xs font-semibold tracking-[0.12em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire"
                >
                  {editingId ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Enregistrer
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      Ajouter
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
