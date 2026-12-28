"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  Check,
  Edit3,
  LayoutGrid,
  List,
  Mail,
  MapPin,
  Phone,
  PhoneCall,
  Plus,
  Search,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { optimizeImageToWebP } from "@/lib/mediaOptimize";
import { getMediaUrl, uploadMediaToStorage } from "@/lib/storage";

interface ClientProfile {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  siret: string;
  address: string;
  instagram: string;
  social_links: Record<string, string>;
  photo_url: string;
  notes: string;
  to_recontact: boolean;
}

function normalizeClient(row: Record<string, unknown>): ClientProfile {
  const rawLinks =
    row.social_links &&
    typeof row.social_links === "object" &&
    !Array.isArray(row.social_links)
      ? (row.social_links as Record<string, string>)
      : {};
  return {
    id: String(row.id ?? ""),
    name: typeof row.name === "string" ? row.name : "",
    company: typeof row.company === "string" ? row.company : "",
    email: typeof row.email === "string" ? row.email : "",
    phone: typeof row.phone === "string" ? row.phone : "",
    siret: typeof row.siret === "string" ? row.siret : "",
    address: typeof row.address === "string" ? row.address : "",
    instagram: typeof rawLinks.instagram === "string" ? rawLinks.instagram : "",
    social_links: rawLinks,
    photo_url: typeof row.photo_url === "string" ? row.photo_url : "",
    notes: typeof row.notes === "string" ? row.notes : "",
    to_recontact: Boolean(row.to_recontact),
  };
}

function formatClientDocCode(id: string): string {
  const cleaned = id.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  return cleaned.length > 6 ? cleaned.slice(0, 6) : cleaned.padStart(4, "0");
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CG";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export default function AdminClientsPage() {
  const [clients, setClients] = useState<ClientProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"all" | "recontact">("all");
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [copiedInfo, setCopiedInfo] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Modales
  const [detailClient, setDetailClient] = useState<ClientProfile | null>(null);
  const [showFormModal, setShowFormModal] = useState(false);
  const [editing, setEditing] = useState<ClientProfile | null>(null);

  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [siret, setSiret] = useState("");
  const [address, setAddress] = useState("");
  const [instagram, setInstagram] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [toRecontact, setToRecontact] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 4500);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    let active = true;
    const loadClients = async () => {
      if (!isSupabaseConfigured() || !supabase) {
        if (active) setIsLoading(false);
        return;
      }
      const { data, error } = await supabase
        .from("clients")
        .select("*")
        .order("created_at", { ascending: false });

      if (!active) return;
      if (error) {
        setFeedback({
          text: `Erreur de chargement des clients : ${error.message}`,
          type: "error",
        });
      } else if (data) {
        setClients(
          data.map((row) => normalizeClient(row as Record<string, unknown>))
        );
      }
      setIsLoading(false);
    };
    void loadClients();
    return () => {
      active = false;
    };
  }, []);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setModalError(null);
    setIsUploadingPhoto(true);
    try {
      const optimized = await optimizeImageToWebP(file, 900, 0.88);
      const res = await uploadMediaToStorage(optimized.file, "clients");
      if ("error" in res) {
        setModalError(res.error);
      } else {
        setPhotoUrl(res.publicUrl);
      }
    } catch {
      setModalError("Impossible de préparer la photo pour l'envoi.");
    } finally {
      setIsUploadingPhoto(false);
      e.target.value = "";
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clients.filter((c) => {
      if (activeTab === "recontact" && !c.to_recontact) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.company.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.instagram.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q)
      );
    });
  }, [clients, activeTab, query]);

  const handleCopy = (value: string, label: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!value) return;
    void navigator.clipboard.writeText(value);
    setCopiedInfo(`${label} copié : ${value}`);
    window.setTimeout(() => setCopiedInfo(null), 2200);
  };

  const openFormModal = (client?: ClientProfile) => {
    setModalError(null);
    if (client) {
      setEditing(client);
      setName(client.name);
      setCompany(client.company);
      setEmail(client.email);
      setPhone(client.phone);
      setSiret(client.siret);
      setAddress(client.address);
      setInstagram(client.instagram);
      setPhotoUrl(client.photo_url);
      setNotes(client.notes);
      setToRecontact(client.to_recontact);
    } else {
      setEditing(null);
      setName("");
      setCompany("");
      setEmail("");
      setPhone("");
      setSiret("");
      setAddress("");
      setInstagram("");
      setPhotoUrl("");
      setNotes("");
      setToRecontact(false);
    }
    setShowFormModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setModalError("Le nom ou la raison sociale est obligatoire.");
      return;
    }

    setModalError(null);
    const trimmedInstagram = instagram.trim();
    const nextLinks: Record<string, string> = {
      ...(editing?.social_links ?? {}),
    };
    if (trimmedInstagram) {
      nextLinks.instagram = trimmedInstagram;
    } else {
      delete nextLinks.instagram;
    }

    if (!isSupabaseConfigured() || !supabase) {
      setModalError("Base de données non configurée.");
      return;
    }

    setIsSaving(true);
    try {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id;
      if (!userId) {
        setModalError("Session expirée. Veuillez vous reconnecter.");
        return;
      }

      const payload = {
        user_id: userId,
        name: trimmedName,
        company: company.trim() || null,
        email: email.trim() || null,
        phone: phone.trim() || null,
        siret: siret.trim() || null,
        address: address.trim() || null,
        photo_url: photoUrl.trim() || null,
        social_links: nextLinks,
        notes: notes.trim() || null,
        to_recontact: toRecontact,
      };

      if (editing) {
        const { data, error } = await supabase
          .from("clients")
          .update(payload)
          .eq("id", editing.id)
          .select()
          .single();

        if (error || !data) {
          setModalError(
            error?.message || "Impossible de mettre à jour la fiche client."
          );
          return;
        }
        const updated = normalizeClient(data as Record<string, unknown>);
        setClients((prev) =>
          prev.map((c) => (c.id === editing.id ? updated : c))
        );
        if (detailClient?.id === editing.id) setDetailClient(updated);
        setFeedback({ text: "Fiche client mise à jour.", type: "success" });
      } else {
        const { data, error } = await supabase
          .from("clients")
          .insert([payload])
          .select()
          .single();

        if (error || !data) {
          setModalError(error?.message || "Impossible de créer la fiche client.");
          return;
        }
        const created = normalizeClient(data as Record<string, unknown>);
        setClients((prev) => [created, ...prev]);
        setFeedback({ text: "Fiche client enregistrée.", type: "success" });
      }

      setShowFormModal(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!isSupabaseConfigured() || !supabase) {
      setFeedback({
        text: "Base de données non configurée.",
        type: "error",
      });
      return;
    }

    const { error } = await supabase.from("clients").delete().eq("id", id);
    if (error) {
      setFeedback({
        text: `Impossible de supprimer la fiche client : ${error.message}`,
        type: "error",
      });
      return;
    }
    setClients((prev) => prev.filter((c) => c.id !== id));
    if (detailClient?.id === id) setDetailClient(null);
    setFeedback({ text: "Fiche client supprimée.", type: "success" });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* En-tête identique à Zénith Production */}
      <header className="flex flex-col justify-between gap-4 border-b border-cg-shellstone pb-5 lg:flex-row lg:items-center">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.26em] text-cg-royale uppercase">
            Comptabilité &amp; Répertoire
          </p>
          <h1 className="mt-1 flex items-center gap-3 text-2xl font-semibold tracking-tight text-cg-black uppercase sm:text-3xl">
            <Users className="h-7 w-7 text-cg-royale" />
            Fiches Clients
          </h1>
          <p className="mt-1 text-xs text-cg-muted">
            Cartes d&apos;identité clients CG Audiovisuel et contacts à
            recontacter.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-cg-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nom, société, Instagram…"
              className="h-10 w-full border border-cg-shellstone bg-cg-white pr-3 pl-9 text-xs text-cg-ink focus:border-cg-royale focus:outline-none"
            />
          </div>

          <div className="inline-flex border border-cg-shellstone bg-cg-white p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              title="Vue cartes"
              className={`inline-flex h-8 w-9 items-center justify-center transition-colors ${
                viewMode === "grid"
                  ? "bg-cg-royale text-cg-white"
                  : "text-cg-muted hover:text-cg-black"
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              title="Vue liste"
              className={`inline-flex h-8 w-9 items-center justify-center transition-colors ${
                viewMode === "list"
                  ? "bg-cg-royale text-cg-white"
                  : "text-cg-muted hover:text-cg-black"
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => openFormModal()}
            className="inline-flex h-10 items-center gap-1.5 bg-cg-royale px-5 text-xs font-semibold tracking-[0.12em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire"
          >
            <Plus className="h-4 w-4" />
            Nouveau client
          </button>
        </div>
      </header>

      {/* Onglets Clients / À recontacter + compteur */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex border border-cg-shellstone bg-cg-white p-1">
          <button
            type="button"
            onClick={() => setActiveTab("all")}
            className={`px-4 py-1.5 text-[11px] font-semibold tracking-[0.12em] uppercase transition-colors ${
              activeTab === "all"
                ? "bg-cg-royale text-cg-white"
                : "text-cg-muted hover:text-cg-black"
            }`}
          >
            Clients
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("recontact")}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-[11px] font-semibold tracking-[0.12em] uppercase transition-colors ${
              activeTab === "recontact"
                ? "bg-cg-royale text-cg-white"
                : "text-cg-muted hover:text-cg-black"
            }`}
          >
            <PhoneCall className="h-3.5 w-3.5" />
            À recontacter
          </button>
        </div>

        <span className="text-xs font-medium text-cg-muted tabular-nums">
          {filtered.length} / {clients.length} fiches
        </span>
      </div>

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

      {copiedInfo && (
        <div className="inline-flex items-center gap-2 border border-cg-royale/30 bg-cg-white px-3.5 py-2 text-xs font-medium text-cg-royale">
          <Check className="h-3.5 w-3.5" />
          {copiedInfo}
        </div>
      )}

      {/* GRILLE 5 COLONNES STYLE CARTES D'IDENTITÉ ZÉNITH */}
      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="aspect-[3/4] animate-pulse border border-cg-shellstone bg-cg-white"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="border border-cg-shellstone bg-cg-white px-6 py-12 text-center">
          <Users className="mx-auto h-6 w-6 text-cg-muted/50" />
          <p className="mt-2 text-xs text-cg-muted">
            {query.trim() || activeTab === "recontact"
              ? "Aucune fiche client ne correspond à votre filtre."
              : "Aucune fiche client enregistrée pour le moment."}
          </p>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filtered.map((client) => (
            <div
              key={client.id}
              onClick={() => setDetailClient(client)}
              className="group relative flex aspect-[3/4] cursor-pointer flex-col justify-between overflow-hidden border border-cg-shellstone bg-cg-royale transition-all duration-200 hover:border-cg-royale hover:shadow-xl"
            >
              {/* Fond photo ou monogramme CG© */}
              {client.photo_url ? (
                <img
                  src={getMediaUrl(client.photo_url)}
                  alt={client.name}
                  className="absolute inset-0 h-full w-full object-cover grayscale contrast-110 transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-cg-royale via-cg-royale to-cg-black/90 text-cg-white/25">
                  <span className="font-serif text-4xl font-bold">CG©</span>
                  <span className="mt-2 text-sm font-semibold tracking-[0.2em] text-cg-quicksand/80">
                    {getInitials(client.name)}
                  </span>
                </div>
              )}

              {/* Dégradés haut & bas pour lisibilité parfaite */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-b from-black/75 via-transparent to-black/90"
              />

              {/* Haut de carte : Nom + Badge CG© */}
              <div className="relative z-10 flex items-start justify-between gap-2 p-3.5">
                <p className="truncate text-sm font-semibold text-cg-white">
                  {client.name}
                </p>
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center bg-cg-royale font-serif text-[10px] font-bold text-cg-quicksand ring-1 ring-cg-quicksand/50">
                  CG
                </span>
              </div>

              {/* Bas de carte : Société + barre d'icônes */}
              <div className="relative z-10 mt-auto">
                <div className="px-3.5 pb-2.5">
                  {client.to_recontact && (
                    <span className="mb-1.5 inline-block bg-cg-quicksand px-2 py-0.5 text-[9px] font-semibold tracking-[0.14em] text-cg-black uppercase">
                      À recontacter
                    </span>
                  )}
                  <p className="truncate text-xs font-medium text-cg-white/85">
                    {client.company || "Particulier"}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-cg-white/15 bg-cg-black/70 px-3 py-2 backdrop-blur-sm">
                  <div className="flex items-center gap-2">
                    {client.email ? (
                      <button
                        type="button"
                        onClick={(e) => handleCopy(client.email, "E-mail", e)}
                        title={client.email}
                        className="text-cg-white/75 transition-colors hover:text-cg-quicksand"
                      >
                        <Mail className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                    {client.phone ? (
                      <button
                        type="button"
                        onClick={(e) => handleCopy(client.phone, "Téléphone", e)}
                        title={client.phone}
                        className="text-cg-white/75 transition-colors hover:text-cg-quicksand"
                      >
                        <Phone className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                    {!client.email && !client.phone && (
                      <span className="text-[10px] text-cg-white/50">
                        Aucun contact
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openFormModal(client);
                      }}
                      title="Modifier"
                      className="text-cg-white/75 transition-colors hover:text-cg-white"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleDelete(client.id, e)}
                      title="Supprimer"
                      className="text-red-300 transition-colors hover:text-red-200"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* VUE LISTE */
        <div className="divide-y divide-cg-shellstone border border-cg-shellstone bg-cg-white">
          {filtered.map((client) => (
            <div
              key={client.id}
              onClick={() => setDetailClient(client)}
              className="flex cursor-pointer flex-col justify-between gap-4 p-4 transition-colors hover:bg-cg-swan/50 sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden bg-cg-royale text-xs font-semibold text-cg-quicksand">
                  {client.photo_url ? (
                    <img
                      src={getMediaUrl(client.photo_url)}
                      alt={client.name}
                      className="h-full w-full object-cover grayscale"
                    />
                  ) : (
                    getInitials(client.name)
                  )}
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-cg-black">
                      {client.name}
                    </p>
                    {client.to_recontact && (
                      <span className="bg-cg-quicksand/40 px-2 py-0.5 text-[10px] font-semibold text-cg-black uppercase">
                        À recontacter
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-cg-muted">
                    {client.company}
                    {client.address ? ` • ${client.address}` : ""}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-cg-muted">
                {client.email && <span>{client.email}</span>}
                {client.phone && <span className="tabular-nums">{client.phone}</span>}
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openFormModal(client);
                    }}
                    className="inline-flex h-8 w-8 items-center justify-center border border-cg-shellstone bg-cg-white text-cg-ink hover:border-cg-royale"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleDelete(client.id, e)}
                    className="inline-flex h-8 w-8 items-center justify-center border border-red-200 bg-cg-white text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODALE DÉTAIL : STYLE CARTE NATIONALE D'IDENTITÉ FRANÇAISE */}
      {detailClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-cg-black/75 p-4">
          <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-cg-royale/35 bg-gradient-to-br from-[#EEF2F9] via-cg-swan to-[#F9F7F2] shadow-2xl">
            {/* Filigrane discret en arrière-plan */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.04] select-none"
            >
              <span className="font-serif text-[140px] font-bold tracking-widest text-cg-royale">
                CG©
              </span>
            </div>

            {/* En-tête officiel CNI */}
            <div className="relative z-10 flex items-center justify-between border-b border-cg-royale/15 bg-cg-royale/5 px-6 py-3.5">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-7 w-9 items-center justify-center rounded border border-cg-quicksand/60 bg-cg-royale font-serif text-[11px] font-bold text-cg-quicksand">
                  CG©
                </span>
                <div>
                  <p className="text-[9px] font-bold tracking-[0.22em] text-cg-royale uppercase">
                    CG Audiovisuel · Photographie &amp; Vidéo
                  </p>
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-cg-black uppercase">
                    Carte d&apos;Identité Client
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <span className="block text-[8px] font-semibold tracking-[0.16em] text-cg-muted uppercase">
                    Document N°
                  </span>
                  <span className="font-mono text-xs font-bold text-cg-royale tabular-nums">
                    CG-{formatClientDocCode(detailClient.id)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailClient(null)}
                  aria-label="Fermer"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-cg-muted transition-colors hover:bg-cg-royale/10 hover:text-cg-royale"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Corps de la carte (Photo à gauche + Champs à droite) */}
            <div className="relative z-10 grid gap-6 p-6 sm:grid-cols-12">
              <div className="sm:col-span-4">
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg border-2 border-cg-royale/25 bg-cg-royale shadow-sm">
                  {detailClient.photo_url ? (
                    <img
                      src={getMediaUrl(detailClient.photo_url)}
                      alt={detailClient.name}
                      className="h-full w-full object-cover grayscale contrast-110"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center text-cg-quicksand/75">
                      <span className="font-serif text-3xl font-bold text-cg-white/30">
                        CG©
                      </span>
                      <span className="mt-1 text-xs font-semibold tracking-[0.2em]">
                        {getInitials(detailClient.name)}
                      </span>
                    </div>
                  )}

                  {/* Cachet officiel rond */}
                  <span className="pointer-events-none absolute right-2 bottom-2 flex h-9 w-9 items-center justify-center rounded-full border border-cg-quicksand/80 bg-cg-royale/85 font-serif text-[9px] font-bold text-cg-quicksand">
                    CG©
                  </span>

                  {detailClient.to_recontact && (
                    <span className="absolute inset-x-0 top-0 bg-cg-quicksand py-0.5 text-center text-[9px] font-bold tracking-[0.14em] text-cg-black uppercase">
                      À recontacter
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col justify-between space-y-3 sm:col-span-8">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <p className="text-[9px] font-semibold tracking-[0.18em] text-cg-sapphire uppercase">
                      Nom / Raison sociale
                    </p>
                    <p className="mt-0.5 text-lg font-bold tracking-tight text-cg-black uppercase">
                      {detailClient.name}
                    </p>
                  </div>

                  <div>
                    <p className="text-[9px] font-semibold tracking-[0.18em] text-cg-sapphire uppercase">
                      Structure / Haras
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-cg-royale">
                      <Building2 className="h-3.5 w-3.5 shrink-0" />
                      {detailClient.company || "Particulier"}
                    </p>
                  </div>

                  <div>
                    <p className="text-[9px] font-semibold tracking-[0.18em] text-cg-sapphire uppercase">
                      Domicile / Ville
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-cg-ink">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-cg-royale" />
                      {detailClient.address || "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-[9px] font-semibold tracking-[0.18em] text-cg-sapphire uppercase">
                      E-mail
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-cg-ink">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-cg-royale" />
                      {detailClient.email || "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-[9px] font-semibold tracking-[0.18em] text-cg-sapphire uppercase">
                      Téléphone
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-cg-ink tabular-nums">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-cg-royale" />
                      {detailClient.phone || "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-[9px] font-semibold tracking-[0.18em] text-cg-sapphire uppercase">
                      Instagram
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-cg-royale">
                      {detailClient.instagram || "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-[9px] font-semibold tracking-[0.18em] text-cg-sapphire uppercase">
                      N° SIRET
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-cg-ink tabular-nums">
                      {detailClient.siret || "—"}
                    </p>
                  </div>
                </div>

                {detailClient.notes && (
                  <div className="border-t border-cg-royale/15 pt-2">
                    <p className="text-[9px] font-semibold tracking-[0.18em] text-cg-sapphire uppercase">
                      Observations
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-cg-ink">
                      {detailClient.notes}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Zone MRZ 2 lignes façon CNI + bouton Modifier */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-t border-cg-royale/15 bg-[#E9E4DA]/80 px-6 py-3">
              <div className="min-w-0 font-mono text-[10px] leading-tight tracking-[0.2em] text-cg-ink/70 uppercase select-none">
                <p className="truncate">
                  IDCGFRACGAUDIOVISUEL&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;
                  {formatClientDocCode(detailClient.id)}
                </p>
                <p className="truncate">
                  {detailClient.name
                    .toUpperCase()
                    .replace(/[^A-Z0-9]+/g, "<")
                    .slice(0, 26)}
                  &lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;
                </p>
              </div>

              <button
                type="button"
                onClick={() => openFormModal(detailClient)}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-cg-royale px-4 text-[11px] font-semibold tracking-[0.1em] text-cg-white uppercase hover:bg-cg-sapphire"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Modifier
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODALE CRÉATION / ÉDITION : STYLE CNI FRANÇAISE */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-cg-black/75 p-4">
          <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-cg-royale/35 bg-gradient-to-br from-[#EEF2F9] via-cg-swan to-[#F9F7F2] shadow-2xl">
            <div className="flex items-center justify-between border-b border-cg-royale/15 bg-cg-royale/5 px-6 py-3.5">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-7 w-9 items-center justify-center rounded border border-cg-quicksand/60 bg-cg-royale font-serif text-[11px] font-bold text-cg-quicksand">
                  CG©
                </span>
                <div>
                  <p className="text-[9px] font-bold tracking-[0.22em] text-cg-royale uppercase">
                    CG Audiovisuel · Photographie &amp; Vidéo
                  </p>
                  <h2 className="text-[11px] font-semibold tracking-[0.14em] text-cg-black uppercase">
                    {editing
                      ? `Édition Carte d'Identité · N° CG-${formatClientDocCode(editing.id)}`
                      : "Nouvelle Carte d'Identité Client"}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-cg-muted hover:bg-cg-royale/10 hover:text-cg-royale"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6">
              {modalError && (
                <div className="mb-4 flex items-start justify-between gap-2 border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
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
              <div className="grid gap-6 sm:grid-cols-12">
                {/* Photo d'identité à gauche */}
                <div className="space-y-2.5 sm:col-span-4">
                  <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg border-2 border-cg-royale/25 bg-cg-royale shadow-sm">
                    {photoUrl.trim() ? (
                      <img
                        src={getMediaUrl(photoUrl)}
                        alt={name || "Aperçu"}
                        className="h-full w-full object-cover grayscale contrast-110"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center text-cg-quicksand/75">
                        <span className="font-serif text-3xl font-bold text-cg-white/30">
                          CG©
                        </span>
                        <span className="mt-1 text-xs font-semibold tracking-[0.2em]">
                          {getInitials(name || "CG")}
                        </span>
                      </div>
                    )}
                    <span className="pointer-events-none absolute right-2 bottom-2 flex h-9 w-9 items-center justify-center rounded-full border border-cg-quicksand/80 bg-cg-royale/85 font-serif text-[9px] font-bold text-cg-quicksand">
                      CG©
                    </span>
                  </div>
                  <div className="space-y-2">
                    <label className="inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-cg-royale bg-cg-white px-3 text-[11px] font-semibold text-cg-royale uppercase transition-colors hover:bg-cg-royale hover:text-cg-white">
                      <Upload className="h-3.5 w-3.5" />
                      {isUploadingPhoto ? "Envoi R2…" : "Importer photo (R2)"}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                    <input
                      type="text"
                      value={photoUrl}
                      onChange={(e) => setPhotoUrl(e.target.value)}
                      placeholder="https://media.cgaudiovisuel.fr/..."
                      className="h-8 w-full rounded border border-cg-shellstone bg-cg-white px-2.5 text-[11px] text-cg-muted"
                    />
                  </div>
                </div>

                {/* Champs à droite */}
                <div className="space-y-3 sm:col-span-8">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-[9px] font-semibold tracking-[0.14em] text-cg-sapphire uppercase">
                        Nom / Raison sociale *
                      </label>
                      <input
                        required
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="mt-1 h-9 w-full rounded border border-cg-shellstone bg-cg-white px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-semibold tracking-[0.14em] text-cg-sapphire uppercase">
                        Structure / Haras
                      </label>
                      <input
                        type="text"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="Particulier"
                        className="mt-1 h-9 w-full rounded border border-cg-shellstone bg-cg-white px-3 text-sm"
                      />
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-[9px] font-semibold tracking-[0.14em] text-cg-sapphire uppercase">
                        E-mail
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="mt-1 h-9 w-full rounded border border-cg-shellstone bg-cg-white px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-semibold tracking-[0.14em] text-cg-sapphire uppercase">
                        Téléphone
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="mt-1 h-9 w-full rounded border border-cg-shellstone bg-cg-white px-3 text-sm"
                      />
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-[9px] font-semibold tracking-[0.14em] text-cg-sapphire uppercase">
                        Instagram
                      </label>
                      <input
                        type="text"
                        value={instagram}
                        onChange={(e) => setInstagram(e.target.value)}
                        placeholder="@pseudo"
                        className="mt-1 h-9 w-full rounded border border-cg-shellstone bg-cg-white px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-semibold tracking-[0.14em] text-cg-sapphire uppercase">
                        Domicile / Ville
                      </label>
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="mt-1 h-9 w-full rounded border border-cg-shellstone bg-cg-white px-3 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[9px] font-semibold tracking-[0.14em] text-cg-sapphire uppercase">
                      N° SIRET
                    </label>
                    <input
                      type="text"
                      value={siret}
                      onChange={(e) => setSiret(e.target.value)}
                      className="mt-1 h-9 w-full rounded border border-cg-shellstone bg-cg-white px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-semibold tracking-[0.14em] text-cg-sapphire uppercase">
                      Observations / Notes
                    </label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="mt-1 w-full rounded border border-cg-shellstone bg-cg-white p-2.5 text-sm"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs font-semibold uppercase">
                    <input
                      type="checkbox"
                      checked={toRecontact}
                      onChange={(e) => setToRecontact(e.target.checked)}
                      className="h-4 w-4 accent-cg-royale"
                    />
                    À recontacter
                  </label>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-cg-royale/15 pt-4">
                <span className="font-mono text-[10px] tracking-[0.18em] text-cg-muted uppercase select-none">
                  IDCGFRACGAUDIOVISUEL&lt;&lt;
                  {(name || "CLIENT")
                    .toUpperCase()
                    .replace(/[^A-Z0-9]+/g, "<")
                    .slice(0, 14)}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowFormModal(false)}
                    className="h-9 rounded-lg border border-cg-shellstone bg-cg-white px-4 text-xs font-semibold uppercase"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving || isUploadingPhoto}
                    className="h-9 rounded-lg bg-cg-royale px-5 text-xs font-semibold text-cg-white uppercase hover:bg-cg-sapphire disabled:opacity-60"
                  >
                    {isSaving ? "Enregistrement…" : "Enregistrer"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
