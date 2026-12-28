"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Edit3,
  Globe,
  Handshake,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { getMediaUrl, uploadMediaToStorage } from "@/lib/storage";
import { optimizeImageToWebP } from "@/lib/mediaOptimize";
import { purgeCache } from "@/app/actions/revalidate";
import type { PartnerItem } from "@/types";

const PAGE_SIZE = 15;

function normalizePartner(row: Record<string, unknown>): PartnerItem {
  const rawLinks =
    row.links && typeof row.links === "object" && !Array.isArray(row.links)
      ? (row.links as Record<string, string>)
      : {};
  return {
    id: Number(row.id),
    user_id: typeof row.user_id === "string" ? row.user_id : undefined,
    name: typeof row.name === "string" ? row.name : "",
    logo_url: typeof row.logo_url === "string" ? row.logo_url : "",
    website_url:
      typeof rawLinks.website === "string"
        ? rawLinks.website
        : typeof row.website_url === "string"
          ? row.website_url
          : "",
    links: rawLinks,
    display_order: Number(row.display_order ?? 0),
    is_visible: Boolean(row.is_visible ?? true),
    created_at:
      typeof row.created_at === "string" ? row.created_at : undefined,
  };
}

export default function AdminPartenairesPage() {
  const [partners, setPartners] = useState<PartnerItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Modale création / édition
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingLinks, setEditingLinks] = useState<Record<string, string>>({});
  const [name, setName] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [isVisible, setIsVisible] = useState(true);
  const [isUploading, setIsUploading] = useState(false);

  const [feedback, setFeedback] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const loadMoreRef = useRef<HTMLDivElement | null>(null);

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

  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsModalOpen(false);
        setEditingId(null);
        setModalError(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isModalOpen]);

  const load = async () => {
    if (!supabase) return;
    const { data } = await supabase
      .from("partners")
      .select("*")
      .order("display_order", { ascending: true });

    if (data) {
      setPartners(
        data.map((row) => normalizePartner(row as Record<string, unknown>))
      );
    }
    setIsLoading(false);
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      if (!isSupabaseConfigured() || !supabase) {
        if (active) setIsLoading(false);
        return;
      }
      const { data } = await supabase
        .from("partners")
        .select("*")
        .order("display_order", { ascending: true });

      if (!active) return;
      if (data) {
        setPartners(
          data.map((row) => normalizePartner(row as Record<string, unknown>))
        );
      }
      setIsLoading(false);
    };
    void init();
    return () => {
      active = false;
    };
  }, []);

  const filteredPartners = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return partners;
    return partners.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.website_url ?? "").toLowerCase().includes(q)
    );
  }, [partners, searchQuery]);

  const displayedPartners = useMemo(
    () => filteredPartners.slice(0, visibleCount),
    [filteredPartners, visibleCount]
  );

  const hasMore = visibleCount < filteredPartners.length;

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
  }, [hasMore, filteredPartners.length]);

  const openCreateModal = () => {
    setEditingId(null);
    setEditingLinks({});
    setName("");
    setLogoUrl("");
    setWebsiteUrl("");
    setIsVisible(true);
    setModalError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (partner: PartnerItem) => {
    setEditingId(partner.id);
    setEditingLinks(partner.links ?? {});
    setName(partner.name);
    setLogoUrl(partner.logo_url ?? "");
    setWebsiteUrl(partner.website_url ?? "");
    setIsVisible(partner.is_visible);
    setModalError(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setEditingLinks({});
    setModalError(null);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setModalError(null);
    setIsUploading(true);
    try {
      const optimized = await optimizeImageToWebP(file, 800, 0.9);
      const res = await uploadMediaToStorage(optimized.file, "partners");
      if ("error" in res) {
        setModalError(res.error);
      } else {
        setLogoUrl(res.publicUrl);
      }
    } catch {
      setModalError("Impossible de préparer le logo pour l'envoi.");
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setModalError("Le nom du partenaire est obligatoire.");
      return;
    }

    setFeedback(null);
    setModalError(null);

    if (!isSupabaseConfigured() || !supabase) {
      if (editingId) {
        setPartners((prev) =>
          prev.map((p) =>
            p.id === editingId
              ? {
                  ...p,
                  name: trimmedName,
                  logo_url: logoUrl.trim(),
                  website_url: websiteUrl.trim(),
                  is_visible: isVisible,
                }
              : p
          )
        );
        setFeedback({
          text: "Partenaire mis à jour (aperçu local).",
          type: "success",
        });
      } else {
        const newItem: PartnerItem = {
          id: Date.now(),
          user_id: "local",
          name: trimmedName,
          logo_url: logoUrl.trim(),
          website_url: websiteUrl.trim(),
          display_order: partners.length + 1,
          is_visible: isVisible,
        };
        setPartners((prev) => [...prev, newItem]);
        setFeedback({
          text: "Partenaire ajouté (aperçu local).",
          type: "success",
        });
      }
      closeModal();
      return;
    }

    const { data: authData } = await supabase.auth.getUser();
    const userId = authData.user?.id;
    if (!userId) return;

    const trimmedWebsite = websiteUrl.trim();
    const nextLinks: Record<string, string> = { ...editingLinks };
    if (trimmedWebsite) {
      nextLinks.website = trimmedWebsite;
    } else {
      delete nextLinks.website;
    }

    const payload = {
      user_id: userId,
      name: trimmedName,
      logo_url: logoUrl.trim(),
      links: nextLinks,
      is_visible: isVisible,
    };

    if (editingId) {
      const { error } = await supabase
        .from("partners")
        .update(payload)
        .eq("id", editingId);
      if (error) {
        setModalError(error.message);
        return;
      }
      setFeedback({ text: "Partenaire mis à jour.", type: "success" });
    } else {
      const { error } = await supabase
        .from("partners")
        .insert([{ ...payload, display_order: partners.length + 1 }]);
      if (error) {
        setModalError(error.message);
        return;
      }
      setFeedback({ text: "Partenaire ajouté.", type: "success" });
    }

    closeModal();
    await purgeCache();
    await load();
  };

  const handleDelete = async (partner: PartnerItem) => {
    if (!isSupabaseConfigured() || !supabase) {
      setPartners((prev) => prev.filter((p) => p.id !== partner.id));
      setFeedback({
        text: `Partenaire « ${partner.name} » supprimé (aperçu local).`,
        type: "success",
      });
      return;
    }
    await supabase.from("partners").delete().eq("id", partner.id);
    setFeedback({
      text: `Partenaire « ${partner.name} » supprimé.`,
      type: "success",
    });
    await purgeCache();
    await load();
  };

  return (
    <div className="w-full space-y-5">
      {/* En-tête compact pleine largeur */}
      <header className="flex flex-col justify-between gap-3 border-b border-cg-shellstone pb-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-cg-sapphire uppercase">
            Section Accueil (Optionnelle)
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-3">
            <h1 className="text-2xl font-semibold text-cg-black sm:text-3xl">
              Partenaires
            </h1>
            <span className="text-xs font-medium text-cg-muted tabular-nums">
              {partners.length} partenaire{partners.length > 1 ? "s" : ""}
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
              placeholder="Rechercher un partenaire…"
              aria-label="Rechercher un partenaire"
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

      {/* Grille pleine largeur 3 colonnes */}
      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-24 animate-pulse border border-cg-shellstone bg-cg-white p-4"
            />
          ))}
        </div>
      ) : displayedPartners.length === 0 ? (
        <div className="border border-cg-shellstone bg-cg-white px-6 py-12 text-center">
          <Handshake className="mx-auto h-6 w-6 text-cg-muted/50" />
          <p className="mt-2 text-xs text-cg-muted">
            {searchQuery.trim()
              ? "Aucun partenaire ne correspond à votre recherche."
              : "Aucun partenaire configuré — la section reste masquée sur l'accueil."}
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {displayedPartners.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-3 border border-cg-shellstone bg-cg-white p-4 transition-colors hover:border-cg-sapphire"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-11 w-14 shrink-0 items-center justify-center border border-cg-shellstone/70 bg-cg-swan/50 p-1">
                    {p.logo_url ? (
                      <img
                        src={getMediaUrl(p.logo_url)}
                        alt={p.name}
                        className="max-h-full max-w-full object-contain grayscale"
                      />
                    ) : (
                      <Handshake className="h-4 w-4 text-cg-muted/60" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-cg-black">
                        {p.name}
                      </p>
                      <span
                        className={`shrink-0 px-1.5 py-0.5 text-[9px] font-semibold uppercase ${
                          p.is_visible
                            ? "bg-emerald-50 text-emerald-800"
                            : "bg-cg-shellstone/60 text-cg-muted"
                        }`}
                      >
                        {p.is_visible ? "Visible" : "Masqué"}
                      </span>
                    </div>
                    {p.website_url ? (
                      <p className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate text-[11px] text-cg-muted">
                        <Globe className="h-3 w-3 shrink-0" />
                        <span className="truncate">{p.website_url}</span>
                      </p>
                    ) : (
                      <p className="mt-0.5 text-[11px] text-cg-muted/70">
                        Sans site web
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 gap-1.5">
                  <button
                    type="button"
                    title="Modifier"
                    onClick={() => openEditModal(p)}
                    className="inline-flex h-8 w-8 items-center justify-center border border-cg-shellstone bg-cg-white text-cg-ink transition-colors hover:border-cg-royale hover:bg-cg-royale hover:text-cg-white"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Supprimer"
                    onClick={() => void handleDelete(p)}
                    className="inline-flex h-8 w-8 items-center justify-center border border-red-200 bg-cg-white text-red-700 transition-colors hover:border-red-700 hover:bg-red-700 hover:text-cg-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {hasMore && (
            <div ref={loadMoreRef} className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="inline-flex h-9 items-center border border-cg-shellstone bg-cg-white px-5 text-[11px] font-semibold tracking-[0.12em] text-cg-royale uppercase transition-colors hover:border-cg-royale hover:bg-cg-royale hover:text-cg-white"
              >
                Charger la suite ({filteredPartners.length - visibleCount}{" "}
                restant{filteredPartners.length - visibleCount > 1 ? "s" : ""})
              </button>
            </div>
          )}
        </>
      )}

      {/* Modale Création / Édition */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-cg-black/60 p-4 backdrop-blur-[1px]"
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="partner-modal-title"
        >
          <div
            className="w-full max-w-md border border-cg-shellstone bg-cg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-cg-shellstone bg-cg-royale px-5 py-3.5 text-cg-white">
              <h2
                id="partner-modal-title"
                className="text-xs font-semibold tracking-[0.16em] uppercase"
              >
                {editingId ? "Modifier le partenaire" : "Nouveau partenaire"}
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
                  Nom *
                </label>
                <input
                  required
                  autoFocus
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setModalError(null);
                  }}
                  placeholder="Haras de…"
                  className="mt-1.5 h-10 w-full border border-cg-shellstone bg-cg-swan/40 px-3 text-sm text-cg-black focus:border-cg-royale focus:bg-cg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold tracking-[0.14em] text-cg-ink uppercase">
                  Site web
                </label>
                <input
                  type="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://…"
                  className="mt-1.5 h-10 w-full border border-cg-shellstone bg-cg-swan/40 px-3 text-sm focus:border-cg-royale focus:bg-cg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold tracking-[0.14em] text-cg-ink uppercase">
                  Logo (Cloudflare R2)
                </label>
                <div className="mt-1.5 flex items-center gap-3">
                  {logoUrl && (
                    <div className="flex h-10 w-16 shrink-0 items-center justify-center border border-cg-shellstone bg-cg-swan/40 p-1">
                      <img
                        src={getMediaUrl(logoUrl)}
                        alt="Aperçu logo"
                        className="max-h-full max-w-full object-contain grayscale"
                      />
                    </div>
                  )}
                  <label className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 border border-cg-royale px-3 text-xs font-semibold text-cg-royale uppercase transition-colors hover:bg-cg-royale hover:text-cg-white">
                    <Upload className="h-3.5 w-3.5" />
                    {isUploading
                      ? "Upload…"
                      : logoUrl
                        ? "Changer le logo"
                        : "Importer un logo"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs font-semibold text-cg-ink uppercase">
                <input
                  type="checkbox"
                  checked={isVisible}
                  onChange={(e) => setIsVisible(e.target.checked)}
                  className="h-4 w-4 accent-cg-royale"
                />
                Afficher sur l&apos;accueil
              </label>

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
