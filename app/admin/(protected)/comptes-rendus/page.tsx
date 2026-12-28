"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Edit3,
  FileText,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import CompteRenduDocumentEditor from "@/components/admin/CompteRenduDocumentEditor";

interface ClientOption {
  id: string;
  name: string;
  company: string;
}

interface CompteRenduItem {
  id: number;
  title: string;
  client_id: string | null;
  client_name: string | null;
  content_html: string;
  updated_at: string;
}

function normalizeReport(
  row: Record<string, unknown>,
  clientsById: Map<string, string>
): CompteRenduItem {
  const clientId = typeof row.client_id === "string" ? row.client_id : null;
  const clientObj =
    row.client && typeof row.client === "object"
      ? (row.client as Record<string, unknown>)
      : null;
  const labelFromJoin =
    typeof clientObj?.name === "string"
      ? clientObj.company
        ? `${clientObj.name} (${String(clientObj.company)})`
        : clientObj.name
      : null;

  return {
    id: Number(row.id),
    title: typeof row.title === "string" ? row.title : "Sans titre",
    client_id: clientId,
    client_name: labelFromJoin ?? (clientId ? clientsById.get(clientId) ?? null : null),
    content_html: typeof row.content_html === "string" ? row.content_html : "",
    updated_at:
      typeof row.updated_at === "string"
        ? row.updated_at
        : new Date().toISOString(),
  };
}

function formatDateShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" });
}

function normalizeSearch(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

interface SearchableClientSelectProps {
  readonly value: string;
  readonly clientOptions: readonly ClientOption[];
  readonly onChange: (nextValue: string) => void;
  readonly emptyLabel: string;
  readonly buttonClassName?: string;
  readonly align?: "left" | "right";
}

function SearchableClientSelect({
  value,
  clientOptions,
  onChange,
  emptyLabel,
  buttonClassName = "",
  align = "left",
}: SearchableClientSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();

    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setQuery("");
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setQuery("");
      }
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const q = normalizeSearch(query.trim());
  const options = useMemo(
    () =>
      clientOptions
        .map((c) => (c.company ? `${c.name} (${c.company})` : c.name))
        .filter((label) => !q || normalizeSearch(label).includes(q)),
    [clientOptions, q]
  );

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() =>
          setOpen((prev) => {
            if (prev) setQuery("");
            return !prev;
          })
        }
        aria-expanded={open}
        aria-haspopup="listbox"
        className={`flex items-center justify-between gap-2 text-left transition-colors ${buttonClassName}`}
      >
        <span className="truncate">{value || emptyLabel}</span>
        <ChevronDown
          size={13}
          className={`shrink-0 text-cg-royale transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          className={`absolute top-full z-40 mt-1.5 w-72 overflow-hidden border border-cg-royale bg-cg-white shadow-xl ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          <div className="border-b border-cg-shellstone p-2">
            <div className="relative">
              <Search
                size={13}
                className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-cg-muted"
              />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher un client…"
                className="w-full border border-cg-shellstone bg-cg-swan/50 py-1.5 pr-2.5 pl-8 text-xs text-cg-ink focus:border-cg-royale focus:bg-cg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto py-1">
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
                setQuery("");
              }}
              className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors ${
                !value
                  ? "bg-cg-royale font-semibold text-cg-white"
                  : "text-cg-muted hover:bg-cg-swan hover:text-cg-royale"
              }`}
            >
              <span>{emptyLabel}</span>
              {!value && <Check size={12} className="text-cg-quicksand" />}
            </button>

            {options.map((label) => {
              const selected = value === label;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    onChange(label);
                    setOpen(false);
                    setQuery("");
                  }}
                  className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors ${
                    selected
                      ? "bg-cg-royale font-semibold text-cg-white"
                      : "text-cg-ink hover:bg-cg-swan hover:text-cg-royale"
                  }`}
                >
                  <span className="truncate">{label}</span>
                  {selected && (
                    <Check size={12} className="shrink-0 text-cg-quicksand" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminComptesRendusPage() {
  const [docs, setDocs] = useState<CompteRenduItem[]>([]);
  const [clientOptions, setClientOptions] = useState<ClientOption[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [saveState, setSaveState] = useState<"saved" | "saving">("saved");
  const saveTimerRef = useRef<number | null>(null);

  // Modale création
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newClient, setNewClient] = useState("");

  // Modale renommage
  const [renameTarget, setRenameTarget] = useState<CompteRenduItem | null>(null);
  const [renameTitle, setRenameTitle] = useState("");

  // Modale suppression
  const [deleteTarget, setDeleteTarget] = useState<CompteRenduItem | null>(null);

  const loadReports = async () => {
    if (!isSupabaseConfigured() || !supabase) return;
    const [{ data: cData }, { data: rData }] = await Promise.all([
      supabase
        .from("clients")
        .select("id, name, company")
        .order("name", { ascending: true }),
      supabase
        .from("reports")
        .select("*, client:client_id(id, name, company)")
        .order("updated_at", { ascending: false }),
    ]);

    const clientsList: ClientOption[] = (cData ?? []).map((c) => ({
      id: String(c.id),
      name: String(c.name ?? ""),
      company: typeof c.company === "string" ? c.company : "",
    }));
    setClientOptions(clientsList);

    const map = new Map(
      clientsList.map((c) => [
        c.id,
        c.company ? `${c.name} (${c.company})` : c.name,
      ])
    );

    if (rData) {
      const normalized = rData.map((row) =>
        normalizeReport(row as Record<string, unknown>, map)
      );
      setDocs(normalized);
      setSelectedId((prev) =>
        prev && normalized.some((d) => d.id === prev)
          ? prev
          : normalized[0]?.id ?? null
      );
    }
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      if (!isSupabaseConfigured() || !supabase) return;
      const [{ data: cData }, { data: rData }] = await Promise.all([
        supabase
          .from("clients")
          .select("id, name, company")
          .order("name", { ascending: true }),
        supabase
          .from("reports")
          .select("*, client:client_id(id, name, company)")
          .order("updated_at", { ascending: false }),
      ]);

      if (!active) return;
      const clientsList: ClientOption[] = (cData ?? []).map((c) => ({
        id: String(c.id),
        name: String(c.name ?? ""),
        company: typeof c.company === "string" ? c.company : "",
      }));
      setClientOptions(clientsList);

      const map = new Map(
        clientsList.map((c) => [
          c.id,
          c.company ? `${c.name} (${c.company})` : c.name,
        ])
      );

      if (rData) {
        const normalized = rData.map((row) =>
          normalizeReport(row as Record<string, unknown>, map)
        );
        setDocs(normalized);
        setSelectedId((prev) =>
          prev && normalized.some((d) => d.id === prev)
            ? prev
            : normalized[0]?.id ?? null
        );
      }
    };
    void init();
    return () => {
      active = false;
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  const findClientIdByLabel = (label: string): string | null => {
    if (!label) return null;
    const match = clientOptions.find(
      (c) => (c.company ? `${c.name} (${c.company})` : c.name) === label
    );
    return match?.id ?? null;
  };

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return docs;
    return docs.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        (d.client_name || "").toLowerCase().includes(q)
    );
  }, [docs, searchQuery]);

  const activeDoc = useMemo(
    () => docs.find((d) => d.id === selectedId) ?? null,
    [docs, selectedId]
  );

  const handleContentChange = (nextHtml: string) => {
    if (!activeDoc) return;
    const targetId = activeDoc.id;
    const nowIso = new Date().toISOString();
    setSaveState("saving");
    setDocs((prev) =>
      prev.map((d) =>
        d.id === targetId
          ? { ...d, content_html: nextHtml, updated_at: nowIso }
          : d
      )
    );

    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(async () => {
      if (!isSupabaseConfigured() || !supabase) {
        setSaveState("saved");
        return;
      }
      await supabase
        .from("reports")
        .update({ content_html: nextHtml, updated_at: new Date().toISOString() })
        .eq("id", targetId);
      setSaveState("saved");
    }, 600);
  };

  const handleClientChange = async (nextClient: string) => {
    if (!activeDoc) return;
    const clientId = findClientIdByLabel(nextClient);
    const nowIso = new Date().toISOString();
    setSaveState("saving");
    setDocs((prev) =>
      prev.map((d) =>
        d.id === activeDoc.id
          ? {
              ...d,
              client_id: clientId,
              client_name: nextClient || null,
              updated_at: nowIso,
            }
          : d
      )
    );
    if (isSupabaseConfigured() && supabase) {
      await supabase
        .from("reports")
        .update({ client_id: clientId, updated_at: nowIso })
        .eq("id", activeDoc.id);
    }
    setSaveState("saved");
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !isSupabaseConfigured() || !supabase) return;
    const { data: authData } = await supabase.auth.getUser();
    const userId = authData.user?.id;
    if (!userId) return;

    const clientId = findClientIdByLabel(newClient);
    const { data, error } = await supabase
      .from("reports")
      .insert([
        {
          user_id: userId,
          client_id: clientId,
          title: newTitle.trim(),
          content_html: "",
        },
      ])
      .select("*, client:client_id(id, name, company)")
      .single();

    if (error || !data) return;
    const map = new Map(
      clientOptions.map((c) => [
        c.id,
        c.company ? `${c.name} (${c.company})` : c.name,
      ])
    );
    const created = normalizeReport(data as Record<string, unknown>, map);
    setDocs((prev) => [created, ...prev]);
    setSelectedId(created.id);
    setNewTitle("");
    setNewClient("");
    setShowCreate(false);
  };

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget || !renameTitle.trim() || !isSupabaseConfigured() || !supabase) {
      return;
    }
    const nextTitle = renameTitle.trim();
    const { error } = await supabase
      .from("reports")
      .update({ title: nextTitle, updated_at: new Date().toISOString() })
      .eq("id", renameTarget.id);
    if (error) return;
    setDocs((prev) =>
      prev.map((d) =>
        d.id === renameTarget.id ? { ...d, title: nextTitle } : d
      )
    );
    setRenameTarget(null);
  };

  const handleDelete = async () => {
    if (!deleteTarget || !isSupabaseConfigured() || !supabase) return;
    const { error } = await supabase
      .from("reports")
      .delete()
      .eq("id", deleteTarget.id);
    if (error) return;
    const remaining = docs.filter((d) => d.id !== deleteTarget.id);
    setDocs(remaining);
    if (selectedId === deleteTarget.id) {
      setSelectedId(remaining[0]?.id ?? null);
    }
    setDeleteTarget(null);
  };

  return (
    <div className="-m-5 flex h-[calc(100vh-4.5rem)] flex-col gap-4 overflow-hidden p-5 sm:-m-8 sm:p-6 lg:-m-10 lg:h-screen lg:flex-row lg:p-6">
      {/* PANNEAU GAUCHE : LISTE DES COMPTES-RENDUS (w-72 comme Zénith) */}
      <aside className="flex max-h-64 w-full shrink-0 flex-col border border-cg-shellstone bg-cg-white lg:max-h-none lg:w-72">
        <div className="space-y-3 border-b border-cg-shellstone p-4">
          <div className="flex items-center justify-between gap-2">
            <h1 className="flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-cg-black uppercase">
              <FileText size={16} className="text-cg-royale" />
              Comptes-rendus
            </h1>
            <button
              type="button"
              onClick={() => void loadReports()}
              title="Rafraîchir"
              className="p-1.5 text-cg-muted transition-colors hover:bg-cg-swan hover:text-cg-royale"
            >
              <RefreshCw size={13} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="flex w-full items-center justify-center gap-1.5 bg-cg-royale py-2.5 text-[11px] font-semibold tracking-[0.12em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire"
          >
            <Plus size={14} />
            Nouveau compte-rendu
          </button>

          <div className="relative">
            <Search
              size={13}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-cg-muted"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filtrer…"
              className="w-full border border-cg-shellstone bg-cg-swan/40 py-2 pr-3 pl-8 text-xs text-cg-ink focus:border-cg-royale focus:bg-cg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto p-2">
          {filteredDocs.length === 0 ? (
            <p className="py-8 text-center text-xs text-cg-muted">
              Aucun document.
            </p>
          ) : (
            filteredDocs.map((doc) => {
              const active = doc.id === activeDoc?.id;
              return (
                <div
                  key={doc.id}
                  onClick={() => setSelectedId(doc.id)}
                  className={`group flex cursor-pointer items-center justify-between gap-2 border p-2.5 transition-colors ${
                    active
                      ? "border-cg-royale bg-cg-royale/10 text-cg-black"
                      : "border-transparent hover:bg-cg-swan"
                  }`}
                >
                  <div className="min-w-0">
                    <p
                      className={`truncate text-xs font-semibold ${
                        active ? "text-cg-royale" : "text-cg-black"
                      }`}
                    >
                      {doc.title}
                    </p>
                    <p className="mt-0.5 truncate text-[10px] text-cg-muted">
                      {doc.client_name ? `${doc.client_name} · ` : ""}
                      {formatDateShort(doc.updated_at)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setRenameTarget(doc);
                        setRenameTitle(doc.title);
                      }}
                      title="Renommer"
                      className="p-1 text-cg-muted hover:text-cg-royale"
                    >
                      <Edit3 size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTarget(doc);
                      }}
                      title="Supprimer"
                      className="p-1 text-cg-muted hover:text-red-700"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* PANNEAU DROIT : ÉDITEUR DE COMPTE-RENDU MULTI-PAGES */}
      <section className="flex min-h-0 flex-1 flex-col overflow-hidden border border-cg-shellstone bg-cg-white">
        {!activeDoc ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-cg-muted">
            <FileText size={32} className="mb-3 opacity-30" />
            <p className="text-sm font-semibold text-cg-black">
              Aucun compte-rendu sélectionné
            </p>
            <p className="mt-1 text-xs">
              Sélectionnez un document à gauche ou créez-en un nouveau.
            </p>
          </div>
        ) : (
          <>
            {/* Barre d'en-tête du document */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cg-shellstone bg-cg-white px-5 py-3">
              <div className="min-w-0">
                <h2 className="truncate text-base font-semibold text-cg-black">
                  {activeDoc.title}
                </h2>
                <p className="text-[11px] text-cg-muted">
                  Sauvegarde automatique
                </p>
              </div>

              <div className="flex items-center gap-3">
                <SearchableClientSelect
                  value={activeDoc.client_name ?? ""}
                  clientOptions={clientOptions}
                  onChange={handleClientChange}
                  emptyLabel="Aucun client lié"
                  align="right"
                  buttonClassName="w-56 border border-cg-shellstone bg-cg-swan/50 px-3 py-1.5 text-xs text-cg-ink hover:border-cg-royale"
                />

                <span
                  className={`inline-flex items-center gap-1 border px-2.5 py-1 text-[10px] font-semibold tracking-[0.14em] uppercase ${
                    saveState === "saving"
                      ? "border-amber-300 bg-amber-50 text-amber-800"
                      : "border-emerald-300 bg-emerald-50 text-emerald-800"
                  }`}
                >
                  {saveState === "saving" ? "Sauvegarde…" : "Enregistré"}
                </span>
              </div>
            </div>

            <CompteRenduDocumentEditor
              key={activeDoc.id}
              title={activeDoc.title}
              initialHtml={activeDoc.content_html}
              clientName={activeDoc.client_name}
              onChange={handleContentChange}
            />
          </>
        )}
      </section>

      {/* Modale Création */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-cg-black/70 p-4">
          <div className="w-full max-w-md border border-cg-shellstone bg-cg-white p-6">
            <div className="flex items-center justify-between border-b border-cg-shellstone pb-3">
              <h3 className="text-base font-semibold text-cg-black">
                Nouveau compte-rendu
              </h3>
              <button type="button" onClick={() => setShowCreate(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div>
                <label className="block text-[10px] font-semibold uppercase">
                  Titre *
                </label>
                <input
                  required
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ex: Haras de Brullemail — Repérage"
                  className="mt-1 h-10 w-full border border-cg-shellstone px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase">
                  Client lié (optionnel)
                </label>
                <SearchableClientSelect
                  value={newClient}
                  clientOptions={clientOptions}
                  onChange={setNewClient}
                  emptyLabel="Aucun client lié"
                  buttonClassName="mt-1 h-10 w-full border border-cg-shellstone bg-cg-swan/40 px-3 text-sm text-cg-ink"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="h-10 border border-cg-shellstone px-4 text-xs font-semibold uppercase"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="h-10 bg-cg-royale px-5 text-xs font-semibold text-cg-white uppercase"
                >
                  Créer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modale Renommer */}
      {renameTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-cg-black/70 p-4">
          <div className="w-full max-w-sm border border-cg-shellstone bg-cg-white p-6">
            <div className="flex items-center justify-between border-b border-cg-shellstone pb-3">
              <h3 className="text-base font-semibold text-cg-black">
                Renommer le compte-rendu
              </h3>
              <button type="button" onClick={() => setRenameTarget(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleRename} className="mt-4 space-y-4">
              <input
                required
                type="text"
                value={renameTitle}
                onChange={(e) => setRenameTitle(e.target.value)}
                className="h-10 w-full border border-cg-shellstone px-3 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRenameTarget(null)}
                  className="h-10 border border-cg-shellstone px-4 text-xs font-semibold uppercase"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="h-10 bg-cg-royale px-5 text-xs font-semibold text-cg-white uppercase"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modale Suppression */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-cg-black/70 p-4">
          <div className="w-full max-w-sm border border-cg-shellstone bg-cg-white p-6">
            <h3 className="text-base font-semibold text-cg-black">
              Supprimer ce compte-rendu ?
            </h3>
            <p className="mt-2 text-xs text-cg-muted">
              Le document <strong>{deleteTarget.title}</strong> sera
              définitivement supprimé.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="h-9 border border-cg-shellstone px-4 text-xs font-semibold uppercase"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="h-9 bg-red-700 px-4 text-xs font-semibold text-cg-white uppercase hover:bg-red-800"
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
