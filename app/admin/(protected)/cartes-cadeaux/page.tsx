"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  Gift,
  Layers,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

type GiftCardStatus = "stock" | "active" | "used" | "cancelled";
type DbGiftCardStatus = "disponible" | "vendue" | "utilisee" | "annulee";

const STATUS_TO_DB: Record<GiftCardStatus, DbGiftCardStatus> = {
  stock: "disponible",
  active: "vendue",
  used: "utilisee",
  cancelled: "annulee",
};

const DB_TO_STATUS: Record<string, GiftCardStatus> = {
  disponible: "stock",
  vendue: "active",
  utilisee: "used",
  annulee: "cancelled",
};

interface GiftCardItem {
  id: number;
  code: string;
  status: GiftCardStatus;
  amount_cents: number;
  buyer_name: string;
  recipient_name: string;
  used_for: string;
  sold_at: string;
}

function normalizeGiftCard(row: Record<string, unknown>): GiftCardItem {
  const soldAtRaw = typeof row.sold_at === "string" ? row.sold_at : "";
  const soldAtLabel = soldAtRaw
    ? new Date(soldAtRaw).toLocaleDateString("fr-FR")
    : "—";
  return {
    id: Number(row.id),
    code: typeof row.code === "string" ? row.code : "",
    status: DB_TO_STATUS[String(row.status)] ?? "stock",
    amount_cents: Number(row.amount_cents ?? 0),
    buyer_name: typeof row.buyer_name === "string" ? row.buyer_name : "",
    recipient_name:
      typeof row.recipient_name === "string" ? row.recipient_name : "",
    used_for: typeof row.used_for === "string" ? row.used_for : "",
    sold_at: soldAtLabel,
  };
}

const STATUS_META: Record<GiftCardStatus, { label: string; cls: string }> = {
  stock: { label: "En stock", cls: "border-cg-shellstone bg-cg-swan text-cg-muted" },
  active: { label: "Active", cls: "border-cg-royale/30 bg-cg-royale/10 text-cg-royale" },
  used: { label: "Utilisée", cls: "border-emerald-300 bg-emerald-50 text-emerald-800" },
  cancelled: { label: "Annulée", cls: "border-red-200 bg-red-50 text-red-700" },
};

function formatEuros(cents: number): string {
  return `${(cents / 100).toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} €`;
}

export default function AdminCartesCadeauxPage() {
  const [cards, setCards] = useState<GiftCardItem[]>([]);
  const [feedback, setFeedback] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | GiftCardStatus>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [batchQty, setBatchQty] = useState("10");
  const [batchPrefix, setBatchPrefix] = useState("#");
  const [batchAmount, setBatchAmount] = useState("0");

  const [buyerName, setBuyerName] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [amountEuros, setAmountEuros] = useState("150");

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!isSupabaseConfigured() || !supabase) return;
      const { data, error } = await supabase
        .from("gift_cards")
        .select("*")
        .order("created_at", { ascending: false });

      if (!active) return;
      if (error) {
        setFeedback({
          text: `Erreur chargement : ${error.message}`,
          type: "error",
        });
      } else if (data) {
        setCards(
          data.map((row) => normalizeGiftCard(row as Record<string, unknown>))
        );
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const stock = cards.filter((c) => c.status === "stock").length;
    const active = cards.filter((c) => c.status === "active").length;
    const used = cards.filter((c) => c.status === "used").length;
    const activeValue = cards
      .filter((c) => c.status === "active")
      .reduce((acc, c) => acc + c.amount_cents, 0);
    return { stock, active, used, activeValue };
  }, [cards]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cards.filter((c) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        c.buyer_name.toLowerCase().includes(q) ||
        c.recipient_name.toLowerCase().includes(q)
      );
    });
  }, [cards, statusFilter, searchQuery]);

  const handleAddSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientName.trim()) return;
    if (!isSupabaseConfigured() || !supabase) {
      setFeedback({ text: "Base de données non configurée.", type: "error" });
      return;
    }

    const { data: authData } = await supabase.auth.getUser();
    const userId = authData.user?.id;
    if (!userId) {
      setFeedback({ text: "Session expirée.", type: "error" });
      return;
    }

    const code = `#${String(Date.now()).slice(-6)}`;
    const { data, error } = await supabase
      .from("gift_cards")
      .insert([
        {
          user_id: userId,
          code,
          status: STATUS_TO_DB.active,
          amount_cents: Math.max(0, Math.round((Number(amountEuros) || 0) * 100)),
          buyer_name: buyerName.trim() || "Direct",
          recipient_name: recipientName.trim(),
          sold_at: new Date().toISOString(),
        },
      ])
      .select()
      .single();

    if (error || !data) {
      setFeedback({
        text: error?.message || "Impossible d'émettre la carte.",
        type: "error",
      });
      return;
    }

    setCards((prev) => [
      normalizeGiftCard(data as Record<string, unknown>),
      ...prev,
    ]);
    setBuyerName("");
    setRecipientName("");
    setFeedback({ text: `Carte ${code} émise.`, type: "success" });
  };

  const handleGenerateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured() || !supabase) {
      setFeedback({ text: "Base de données non configurée.", type: "error" });
      return;
    }

    const { data: authData } = await supabase.auth.getUser();
    const userId = authData.user?.id;
    if (!userId) {
      setFeedback({ text: "Session expirée.", type: "error" });
      return;
    }

    const qty = Math.min(Math.max(Number(batchQty) || 1, 1), 100);
    const startIdx = cards.length + 1;
    const cents = Math.max(0, Math.round((Number(batchAmount) || 0) * 100));
    const rows = Array.from({ length: qty }, (_, i) => ({
      user_id: userId,
      code: `${batchPrefix}${String(startIdx + i).padStart(4, "0")}`,
      status: STATUS_TO_DB.stock,
      amount_cents: cents,
      buyer_name: null,
      recipient_name: null,
    }));

    const { data, error } = await supabase
      .from("gift_cards")
      .insert(rows)
      .select();

    if (error || !data) {
      setFeedback({
        text: error?.message || "Impossible de générer le lot.",
        type: "error",
      });
      return;
    }

    const created = data.map((row) =>
      normalizeGiftCard(row as Record<string, unknown>)
    );
    setCards((prev) => [...created, ...prev]);
    setShowBatchModal(false);
    setFeedback({ text: `${created.length} carte(s) générée(s).`, type: "success" });
  };

  const handleConsumeCard = async (card: GiftCardItem) => {
    if (!isSupabaseConfigured() || !supabase) return;
    const { data, error } = await supabase
      .from("gift_cards")
      .update({
        status: STATUS_TO_DB.used,
        used_at: new Date().toISOString(),
        used_for: "Prestation studio",
      })
      .eq("id", card.id)
      .select()
      .single();

    if (error || !data) {
      setFeedback({
        text: error?.message || "Impossible de mettre à jour la carte.",
        type: "error",
      });
      return;
    }
    const updated = normalizeGiftCard(data as Record<string, unknown>);
    setCards((prev) => prev.map((c) => (c.id === card.id ? updated : c)));
    setFeedback({ text: `Carte ${card.code} consommée.`, type: "success" });
  };

  const handleDeleteCard = async (id: number) => {
    if (!isSupabaseConfigured() || !supabase) return;
    const { error } = await supabase.from("gift_cards").delete().eq("id", id);
    if (error) {
      setFeedback({
        text: `Impossible de supprimer la carte : ${error.message}`,
        type: "error",
      });
      return;
    }
    setCards((prev) => prev.filter((c) => c.id !== id));
    setFeedback({ text: "Carte supprimée.", type: "success" });
  };

  const handleExportCsv = () => {
    const header = ["Code", "Statut", "Montant", "Acheteur", "Bénéficiaire", "Date"];
    const rows = filtered.map((c) =>
      [
        c.code,
        STATUS_META[c.status].label,
        (c.amount_cents / 100).toFixed(2),
        c.buyer_name,
        c.recipient_name,
        c.sold_at,
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(";")
    );
    const blob = new Blob(["\uFEFF" + [header.join(";"), ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cg-cartes-cadeaux-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-cg-royale uppercase">
            Activité Studio
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-cg-black sm:text-3xl">
            Cartes Cadeaux
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-9 items-center gap-1.5 border border-cg-shellstone bg-cg-white px-3 text-[11px] font-semibold uppercase hover:border-cg-royale"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => setShowBatchModal(true)}
            className="inline-flex h-9 items-center gap-1.5 bg-cg-royale px-4 text-[11px] font-semibold text-cg-white uppercase hover:bg-cg-sapphire"
          >
            <Layers className="h-3.5 w-3.5" />
            Générer un lot
          </button>
        </div>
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

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="border border-cg-shellstone bg-cg-white p-4">
          <p className="text-[10px] font-semibold text-cg-muted uppercase">En stock</p>
          <p className="mt-1 text-2xl font-semibold text-cg-black tabular-nums">{stats.stock}</p>
        </div>
        <div className="border border-cg-shellstone bg-cg-white p-4">
          <p className="text-[10px] font-semibold text-cg-muted uppercase">Actives</p>
          <p className="mt-1 text-2xl font-semibold text-cg-royale tabular-nums">{stats.active}</p>
        </div>
        <div className="border border-cg-shellstone bg-cg-white p-4">
          <p className="text-[10px] font-semibold text-cg-muted uppercase">Utilisées</p>
          <p className="mt-1 text-2xl font-semibold text-emerald-800 tabular-nums">{stats.used}</p>
        </div>
        <div className="border border-cg-royale bg-cg-royale p-4 text-cg-white">
          <p className="text-[10px] font-semibold text-cg-quicksand uppercase">Encours actif</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{formatEuros(stats.activeValue)}</p>
        </div>
      </div>

      {/* Création unitaire */}
      <form
        onSubmit={handleAddSingle}
        className="grid gap-3 border border-cg-shellstone bg-cg-white p-4 sm:grid-cols-12 sm:items-end"
      >
        <div className="sm:col-span-4">
          <label className="block text-[10px] font-semibold uppercase">Acheteur</label>
          <input
            type="text"
            value={buyerName}
            onChange={(e) => setBuyerName(e.target.value)}
            placeholder="Nom de l'acheteur"
            className="mt-1 h-9 w-full border border-cg-shellstone bg-cg-swan/40 px-3 text-sm"
          />
        </div>
        <div className="sm:col-span-4">
          <label className="block text-[10px] font-semibold uppercase">Bénéficiaire *</label>
          <input
            required
            type="text"
            value={recipientName}
            onChange={(e) => setRecipientName(e.target.value)}
            placeholder="Nom du destinataire"
            className="mt-1 h-9 w-full border border-cg-shellstone bg-cg-swan/40 px-3 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-[10px] font-semibold uppercase">Valeur (€)</label>
          <input
            type="number"
            value={amountEuros}
            onChange={(e) => setAmountEuros(e.target.value)}
            className="mt-1 h-9 w-full border border-cg-shellstone bg-cg-swan/40 px-3 text-sm tabular-nums"
          />
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 bg-cg-royale text-xs font-semibold text-cg-white uppercase hover:bg-cg-sapphire"
          >
            <Plus className="h-4 w-4" />
            Émettre
          </button>
        </div>
      </form>

      {/* Filtres */}
      <div className="flex flex-col gap-3 border border-cg-shellstone bg-cg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-cg-muted" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Code #0001, nom…"
            className="h-9 w-full border border-cg-shellstone bg-cg-swan/40 pr-3 pl-9 text-xs"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["all", "stock", "active", "used"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`h-8 px-3 text-[11px] font-semibold uppercase ${
                statusFilter === st
                  ? "bg-cg-royale text-cg-white"
                  : "border border-cg-shellstone bg-cg-white text-cg-ink"
              }`}
            >
              {st === "all" ? "Toutes" : STATUS_META[st].label}
            </button>
          ))}
        </div>
      </div>

      {/* Liste */}
      <div className="divide-y divide-cg-shellstone border border-cg-shellstone bg-cg-white">
        {filtered.map((card) => (
          <div
            key={card.id}
            className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
          >
            <div className="flex items-center gap-3.5">
              <span className="inline-flex h-10 w-10 items-center justify-center bg-cg-royale text-cg-quicksand">
                <Gift className="h-5 w-5" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="bg-cg-swan px-2 py-0.5 text-xs font-semibold text-cg-royale tabular-nums">
                    {card.code}
                  </span>
                  <span
                    className={`border px-2 py-0.5 text-[10px] font-semibold uppercase ${STATUS_META[card.status].cls}`}
                  >
                    {STATUS_META[card.status].label}
                  </span>
                  {card.recipient_name && (
                    <span className="text-sm font-semibold text-cg-black">
                      {card.recipient_name}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-cg-muted">
                  {card.buyer_name ? `Offert par ${card.buyer_name}` : "Carte vierge en stock"}
                  {card.used_for ? ` • Utilisée : ${card.used_for}` : ""}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-cg-black tabular-nums">
                {formatEuros(card.amount_cents)}
              </span>
              {card.status === "active" && (
                <button
                  type="button"
                  onClick={() => void handleConsumeCard(card)}
                  className="inline-flex h-8 items-center gap-1 border border-emerald-300 bg-emerald-50 px-2.5 text-[11px] font-semibold text-emerald-800 uppercase"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Consommer
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleDeleteCard(card.id)}
                className="inline-flex h-8 w-8 items-center justify-center border border-red-200 text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {showBatchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-cg-black/70 p-4">
          <div className="w-full max-w-md border border-cg-shellstone bg-cg-white p-6">
            <div className="flex items-center justify-between border-b border-cg-shellstone pb-3">
              <h2 className="text-lg font-semibold text-cg-black">
                Générer un lot de cartes
              </h2>
              <button type="button" onClick={() => setShowBatchModal(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleGenerateBatch} className="mt-4 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold uppercase">Quantité</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={batchQty}
                    onChange={(e) => setBatchQty(e.target.value)}
                    className="mt-1 h-10 w-full border border-cg-shellstone px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase">Préfixe</label>
                  <input
                    type="text"
                    value={batchPrefix}
                    onChange={(e) => setBatchPrefix(e.target.value)}
                    className="mt-1 h-10 w-full border border-cg-shellstone px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase">Montant (€)</label>
                  <input
                    type="number"
                    value={batchAmount}
                    onChange={(e) => setBatchAmount(e.target.value)}
                    className="mt-1 h-10 w-full border border-cg-shellstone px-3 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBatchModal(false)}
                  className="h-10 border border-cg-shellstone px-4 text-xs font-semibold uppercase"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="h-10 bg-cg-royale px-5 text-xs font-semibold text-cg-white uppercase"
                >
                  Générer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
