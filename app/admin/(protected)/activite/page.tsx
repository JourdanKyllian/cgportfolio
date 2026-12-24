"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Banknote,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Download,
  Edit3,
  Landmark,
  List,
  Plus,
  Printer,
  Rows2,
  ScrollText,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { CustomSelect } from "@/components/ui/CustomSelect";

type MissionStatus = "prospect" | "en_cours" | "facturee" | "annulee";
type PaymentMethod = "especes" | "cheque" | "virement";

interface MissionItem {
  id: number;
  client_name: string;
  title: string;
  category: string;
  status: MissionStatus;
  budget_cents: number;
  deposit_cents: number;
  payment_method: PaymentMethod;
  planned_date: string;
  notes: string;
}

const CATEGORIES = [
  "Concours Équestre",
  "Reportage Élevage / Haras",
  "Vidéo / Film",
  "Mariage",
  "Sports Collectifs",
  "Autre",
];

const PAYMENT_METHODS: {
  id: PaymentMethod;
  label: string;
  icon: typeof Banknote;
}[] = [
  { id: "virement", label: "Virement", icon: Landmark },
  { id: "cheque", label: "Chèque", icon: ScrollText },
  { id: "especes", label: "Espèces", icon: Banknote },
];

const STATUS_META: Record<
  MissionStatus,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  prospect: {
    label: "Devis / Potentiel",
    shortLabel: "Devis",
    badgeClass: "border-cg-royale/30 bg-cg-royale/10 text-cg-royale",
  },
  en_cours: {
    label: "Validée / En cours",
    shortLabel: "En cours",
    badgeClass: "border-amber-300 bg-amber-50 text-amber-800",
  },
  facturee: {
    label: "Facturée / Payée",
    shortLabel: "Payée",
    badgeClass: "border-emerald-300 bg-emerald-50 text-emerald-800",
  },
  annulee: {
    label: "Annulée",
    shortLabel: "Annulée",
    badgeClass: "border-red-200 bg-red-50 text-red-700",
  },
};

const INITIAL_MISSIONS: MissionItem[] = [
  {
    id: 1,
    client_name: "Pôle Équestre de Saumur",
    title: "Grand Prix Pro Elite — Couverture Photo",
    category: "Concours Équestre",
    status: "facturee",
    budget_cents: 145000,
    deposit_cents: 145000,
    payment_method: "virement",
    planned_date: "2026-05-16",
    notes: "Livraison galerie HD 48h",
  },
  {
    id: 2,
    client_name: "Haras de Brullemail",
    title: "Film de présentation & portraits étalons",
    category: "Reportage Élevage / Haras",
    status: "en_cours",
    budget_cents: 180000,
    deposit_cents: 60000,
    payment_method: "virement",
    planned_date: "2026-05-22",
    notes: "Acompte encaissé, tournage prévu à l'aube",
  },
  {
    id: 3,
    client_name: "Club Hockey Côte Fleurie",
    title: "Tournoi Régional — Photo & Reels",
    category: "Sports Collectifs",
    status: "prospect",
    budget_cents: 75000,
    deposit_cents: 0,
    payment_method: "cheque",
    planned_date: "2026-05-29",
    notes: "Devis envoyé le 12/05",
  },
];

function applyNetFactor(cents: number): number {
  return Math.round(cents * 0.75);
}

function formatEuros(cents: number): string {
  return `${(cents / 100).toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} €`;
}

export default function AdminComptabilitePage() {
  const [missions, setMissions] = useState<MissionItem[]>(INITIAL_MISSIONS);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | MissionStatus>("all");
  const [viewMode, setViewMode] = useState<"list" | "calendar">("list");
  const [kpiPosition, setKpiPosition] = useState<"top" | "left">("top");
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [showNet, setShowNet] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Calendrier mensuel
  const [calYear, setCalYear] = useState(2026);
  const [calMonth, setCalMonth] = useState(4); // Mai 2026

  // Modale création/édition
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [clientName, setClientName] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [status, setStatus] = useState<MissionStatus>("prospect");
  const [budgetEuros, setBudgetEuros] = useState("");
  const [depositEuros, setDepositEuros] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("virement");
  const [plannedDate, setPlannedDate] = useState("");
  const [notes, setNotes] = useState("");

  const importInputRef = useRef<HTMLInputElement>(null);

  // Import d'un brouillon envoyé depuis la calculatrice Prestations
  useEffect(() => {
    const raw = window.sessionStorage.getItem(
      "cg_prestations_to_comptabilite_draft"
    );
    if (!raw) return;
    window.sessionStorage.removeItem("cg_prestations_to_comptabilite_draft");
    try {
      const draft = JSON.parse(raw) as {
        budgetEuros?: number;
        categories?: string[];
        notes?: string;
      };
      const timer = setTimeout(() => {
        setEditingId(null);
        setClientName("");
        setTitle("");
        setCategory(
          draft.categories?.[0] && CATEGORIES.includes(draft.categories[0])
            ? draft.categories[0]
            : CATEGORIES[0]
        );
        setStatus("prospect");
        setBudgetEuros(
          typeof draft.budgetEuros === "number"
            ? draft.budgetEuros.toFixed(2)
            : ""
        );
        setDepositEuros("0");
        setPaymentMethod("virement");
        setPlannedDate(new Date().toISOString().slice(0, 10));
        setNotes(draft.notes || "");
        setShowModal(true);
        setFeedback("Calcul importé depuis Prestations.");
      }, 0);
      return () => clearTimeout(timer);
    } catch {
      // Ignore invalid draft
    }
  }, []);

  const stats = useMemo(() => {
    let potentialCents = 0;
    let potentialNetCents = 0;
    let activeTotalCents = 0;
    let activeNetCents = 0;
    let collectedCents = 0;
    let collectedNetCents = 0;
    for (const m of missions) {
      if (m.status === "prospect") {
        potentialCents += m.budget_cents;
        potentialNetCents += applyNetFactor(m.budget_cents);
      } else if (m.status === "en_cours") {
        activeTotalCents += m.budget_cents;
        activeNetCents += applyNetFactor(m.budget_cents);
        collectedCents += m.deposit_cents;
        collectedNetCents += applyNetFactor(m.deposit_cents);
      } else if (m.status === "facturee") {
        collectedCents += m.budget_cents;
        collectedNetCents += applyNetFactor(m.budget_cents);
      }
    }

    const potential = showNet ? potentialNetCents : potentialCents;
    const active = showNet ? activeNetCents : activeTotalCents;
    const collected = showNet ? collectedNetCents : collectedCents;

    return {
      potential,
      active,
      collected,
      forecast: potential + active,
    };
  }, [missions, showNet]);

  const filteredMissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return missions.filter((m) => {
      if (statusFilter !== "all" && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.client_name.toLowerCase().includes(q) ||
        m.title.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
      );
    });
  }, [missions, searchQuery, statusFilter]);

  const openCreateModal = () => {
    setEditingId(null);
    setClientName("");
    setTitle("");
    setCategory(CATEGORIES[0]);
    setStatus("prospect");
    setBudgetEuros("");
    setDepositEuros("0");
    setPaymentMethod("virement");
    setPlannedDate(new Date().toISOString().slice(0, 10));
    setNotes("");
    setShowModal(true);
  };

  const openEditModal = (m: MissionItem) => {
    setEditingId(m.id);
    setClientName(m.client_name);
    setTitle(m.title);
    setCategory(m.category);
    setStatus(m.status);
    setBudgetEuros((m.budget_cents / 100).toString());
    setDepositEuros((m.deposit_cents / 100).toString());
    setPaymentMethod(m.payment_method);
    setPlannedDate(m.planned_date);
    setNotes(m.notes);
    setShowModal(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const budgetCents = Math.round((Number(budgetEuros) || 0) * 100);
    const depositCents = Math.round((Number(depositEuros) || 0) * 100);
    if (!clientName.trim() || !title.trim()) return;

    const item: MissionItem = {
      id: editingId ?? Date.now(),
      client_name: clientName.trim(),
      title: title.trim(),
      category,
      status,
      budget_cents: budgetCents,
      deposit_cents: depositCents,
      payment_method: paymentMethod,
      planned_date: plannedDate,
      notes: notes.trim(),
    };

    if (editingId) {
      setMissions((prev) => prev.map((m) => (m.id === editingId ? item : m)));
      setFeedback("Mission mise à jour.");
    } else {
      setMissions((prev) => [item, ...prev]);
      setFeedback("Mission ajoutée.");
    }
    setShowModal(false);
  };

  // Export CSV (format UTF-8 BOM + séparateur ;)
  const handleExportCsv = () => {
    const header = [
      "Client",
      "Titre",
      "Catégorie",
      "Statut",
      "Budget (€)",
      "Acompte (€)",
      "Mode de paiement",
      "Date prévue",
      "Notes",
    ];
    const rows = filteredMissions.map((m) =>
      [
        m.client_name,
        m.title,
        m.category,
        STATUS_META[m.status].shortLabel,
        (m.budget_cents / 100).toFixed(2),
        (m.deposit_cents / 100).toFixed(2),
        m.payment_method,
        m.planned_date,
        m.notes.replace(/[\r\n;]+/g, " "),
      ]
        .map((val) => `"${String(val).replace(/"/g, '""')}"`)
        .join(";")
    );
    const csvContent = "\uFEFF" + [header.join(";"), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `cg-comptabilite-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setFeedback("Export CSV téléchargé.");
  };

  // Import CSV
  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length <= 1) {
      setFeedback("Fichier CSV vide ou invalide.");
      return;
    }

    const imported: MissionItem[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i]
        .split(";")
        .map((c) => c.replace(/^"|"$/g, "").replace(/""/g, '"').trim());
      if (!cols[0] || !cols[1]) continue;
      imported.push({
        id: Date.now() + i,
        client_name: cols[0],
        title: cols[1],
        category: cols[2] || "Autre",
        status: "prospect",
        budget_cents: Math.round((parseFloat(cols[4]) || 0) * 100),
        deposit_cents: Math.round((parseFloat(cols[5]) || 0) * 100),
        payment_method:
          cols[6] === "especes" || cols[6] === "cheque" ? cols[6] : "virement",
        planned_date: cols[7] || "",
        notes: cols[8] || "",
      });
    }

    if (imported.length > 0) {
      setMissions((prev) => [...imported, ...prev]);
      setFeedback(`${imported.length} ligne(s) importée(s) depuis le CSV.`);
    }
    e.target.value = "";
  };

  // Export PDF imprimable
  const handleExportPdf = (
    scope: "all" | "prospect" | "en_cours" | "facturee"
  ) => {
    const rows =
      scope === "all"
        ? filteredMissions
        : missions.filter((m) => m.status === scope);
    if (rows.length === 0) {
      setFeedback("Aucune ligne à exporter en PDF pour ce filtre.");
      return;
    }

    const html = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8" />
<title>CG Audiovisuel — Relevé Comptable</title>
<style>
  body { font-family: Montserrat, sans-serif; color: #1A1917; padding: 32px; }
  h1 { color: #0F234D; font-size: 20px; margin-bottom: 4px; }
  p { color: #59544E; font-size: 12px; margin-bottom: 20px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { border: 1px solid #D8CFC8; padding: 8px 10px; text-align: left; }
  th { background: #F5F3EE; color: #0F234D; text-transform: uppercase; font-size: 10px; }
  @media print { body { padding: 16px; } }
</style></head>
<body>
  <h1>CG Audiovisuel — Relevé d'activité</h1>
  <p>Généré le ${new Date().toLocaleDateString("fr-FR")} • Mode : ${showNet ? "Net estimé" : "Brut"}</p>
  <table>
    <thead><tr><th>Client</th><th>Mission</th><th>Catégorie</th><th>Statut</th><th>Budget</th><th>Acompte</th><th>Date</th></tr></thead>
    <tbody>
      ${rows
        .map(
          (m) =>
            `<tr><td>${m.client_name}</td><td>${m.title}</td><td>${m.category}</td><td>${STATUS_META[m.status].shortLabel}</td><td>${formatEuros(showNet ? applyNetFactor(m.budget_cents) : m.budget_cents)}</td><td>${formatEuros(showNet ? applyNetFactor(m.deposit_cents) : m.deposit_cents)}</td><td>${m.planned_date || "—"}</td></tr>`
        )
        .join("")}
    </tbody>
  </table>
  <script>window.onload = () => { window.print(); };</script>
</body></html>`;

    const win = window.open("", "_blank", "width=960,height=720");
    if (!win) {
      setFeedback("Autorisez les pop-ups pour exporter en PDF.");
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  // Jours du calendrier mensuel
  const calendarDays = useMemo(() => {
    const first = new Date(calYear, calMonth, 1);
    const offset = (first.getDay() + 6) % 7;
    const total = new Date(calYear, calMonth + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < offset; i++) cells.push(null);
    for (let d = 1; d <= total; d++) cells.push(d);
    return cells;
  }, [calYear, calMonth]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* En-tête + Actions Export / Import / Brut-Net */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-cg-royale uppercase">
            Activité &amp; Gestion
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-cg-black sm:text-3xl">
            Comptabilité
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowNet((p) => !p)}
            className={`h-9 border px-3 text-[11px] font-semibold uppercase transition-colors ${
              showNet
                ? "border-cg-royale bg-cg-royale text-cg-white"
                : "border-cg-shellstone bg-cg-white text-cg-ink hover:border-cg-royale"
            }`}
          >
            {showNet ? "Vue Net (-25%)" : "Vue Brut"}
          </button>

          <input
            ref={importInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleImportCsv}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="inline-flex h-9 items-center gap-1.5 border border-cg-shellstone bg-cg-white px-3 text-[11px] font-semibold uppercase text-cg-ink hover:border-cg-royale"
          >
            <Upload className="h-3.5 w-3.5" />
            Importer
          </button>

          {/* Bouton Exporter (PDF ou CSV) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setExportMenuOpen((p) => !p)}
              className="inline-flex h-9 items-center gap-1.5 border border-cg-shellstone bg-cg-white px-3 text-[11px] font-semibold uppercase text-cg-ink hover:border-cg-royale"
            >
              <Download className="h-3.5 w-3.5" />
              Exporter
            </button>
            {exportMenuOpen && (
              <div className="absolute right-0 z-30 mt-1 w-36 border border-cg-royale bg-cg-white shadow-lg">
                <button
                  type="button"
                  onClick={() => {
                    setExportMenuOpen(false);
                    handleExportPdf("all");
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold uppercase text-cg-ink hover:bg-cg-swan hover:text-cg-royale"
                >
                  <Printer className="h-3.5 w-3.5" />
                  PDF
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExportMenuOpen(false);
                    handleExportCsv();
                  }}
                  className="flex w-full items-center gap-2 border-t border-cg-shellstone/60 px-3 py-2 text-left text-xs font-semibold uppercase text-cg-ink hover:bg-cg-swan hover:text-cg-royale"
                >
                  <Download className="h-3.5 w-3.5" />
                  CSV
                </button>
              </div>
            )}
          </div>

          {/* Toggle position des KPIs (En haut vs À gauche) */}
          <div
            title="Disposition des indicateurs"
            className="inline-flex border border-cg-shellstone bg-cg-white p-0.5"
          >
            <button
              type="button"
              onClick={() => setKpiPosition("top")}
              title="KPIs en haut"
              className={`inline-flex h-7 w-8 items-center justify-center ${
                kpiPosition === "top"
                  ? "bg-cg-royale text-cg-white"
                  : "text-cg-muted hover:text-cg-black"
              }`}
            >
              <Rows2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setKpiPosition("left")}
              title="KPIs à gauche"
              className={`inline-flex h-7 w-8 items-center justify-center ${
                kpiPosition === "left"
                  ? "bg-cg-royale text-cg-white"
                  : "text-cg-muted hover:text-cg-black"
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-9 items-center gap-1.5 bg-cg-royale px-4 text-[11px] font-semibold text-cg-white uppercase hover:bg-cg-sapphire"
          >
            <Plus className="h-3.5 w-3.5" />
            Nouvelle mission
          </button>
        </div>
      </div>

      {feedback && (
        <div className="flex items-center justify-between border border-cg-royale/30 bg-cg-white px-4 py-2.5 text-xs text-cg-royale">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Disposition globale : KPIs en haut OU KPIs à gauche */}
      <div
        className={
          kpiPosition === "left"
            ? "grid gap-6 lg:grid-cols-12 lg:items-start"
            : "space-y-6"
        }
      >
        {/* Bloc des 4 KPIs */}
        <div
          className={
            kpiPosition === "left"
              ? "grid gap-4 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1"
              : "grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          }
        >
          <div className="border border-cg-shellstone bg-cg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-semibold tracking-[0.18em] text-cg-muted uppercase">
                Potentiel (Devis)
              </p>
              <button
                type="button"
                onClick={() => handleExportPdf("prospect")}
                title="Exporter PDF Devis"
                className="text-cg-muted hover:text-cg-royale"
              >
                <Printer className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-2 text-2xl font-semibold text-cg-royale tabular-nums">
              {formatEuros(stats.potential)}
            </p>
          </div>

          <div className="border border-cg-shellstone bg-cg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-semibold tracking-[0.18em] text-cg-muted uppercase">
                Validées / En cours
              </p>
              <button
                type="button"
                onClick={() => handleExportPdf("en_cours")}
                title="Exporter PDF En cours"
                className="text-cg-muted hover:text-cg-royale"
              >
                <Printer className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-2 text-2xl font-semibold text-amber-700 tabular-nums">
              {formatEuros(stats.active)}
            </p>
          </div>

          <div className="border border-cg-shellstone bg-cg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-semibold tracking-[0.18em] text-cg-muted uppercase">
                Encaissé
              </p>
              <button
                type="button"
                onClick={() => handleExportPdf("facturee")}
                title="Exporter PDF Encaissé"
                className="text-cg-muted hover:text-cg-royale"
              >
                <Printer className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-2 text-2xl font-semibold text-emerald-800 tabular-nums">
              {formatEuros(stats.collected)}
            </p>
          </div>

          <div className="border border-cg-royale bg-cg-royale p-5 text-cg-white">
            <p className="text-[10px] font-semibold tracking-[0.18em] text-cg-quicksand uppercase">
              Prévisionnel
            </p>
            <p className="mt-2 text-2xl font-semibold tabular-nums">
              {formatEuros(stats.forecast)}
            </p>
            <p className="mt-1 text-[10px] text-cg-white/70">
              Potentiel + Validées en cours
            </p>
          </div>
        </div>

        {/* Colonne droite (ou dessous) : Filtres + Liste/Calendrier */}
        <div
          className={
            kpiPosition === "left" ? "space-y-4 lg:col-span-8" : "space-y-4"
          }
        >
          {/* Barre de filtres + Toggle Vue Liste / Calendrier */}
          <div className="flex flex-col gap-3 border border-cg-shellstone bg-cg-white p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-60">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-cg-muted" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Client, mission, catégorie…"
                  className="h-9 w-full border border-cg-shellstone bg-cg-swan/40 pr-3 pl-9 text-xs"
                />
              </div>

              <CustomSelect
                value={statusFilter}
                onChange={(val) =>
                  setStatusFilter(val as "all" | MissionStatus)
                }
                className="w-44"
                buttonClassName="h-9 px-3 text-xs font-semibold uppercase bg-cg-swan/40"
                options={[
                  { value: "all", label: "Tous les statuts" },
                  { value: "prospect", label: "Devis / Potentiel" },
                  { value: "en_cours", label: "En cours" },
                  { value: "facturee", label: "Payée" },
                  { value: "annulee", label: "Annulée" },
                ]}
              />
            </div>

            <div className="inline-flex border border-cg-shellstone p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`inline-flex h-7 items-center gap-1.5 px-3 text-[11px] font-semibold uppercase ${
                  viewMode === "list"
                    ? "bg-cg-royale text-cg-white"
                    : "text-cg-muted hover:text-cg-black"
                }`}
              >
                <List className="h-3.5 w-3.5" />
                Liste
              </button>
              <button
                type="button"
                onClick={() => setViewMode("calendar")}
                className={`inline-flex h-7 items-center gap-1.5 px-3 text-[11px] font-semibold uppercase ${
                  viewMode === "calendar"
                    ? "bg-cg-royale text-cg-white"
                    : "text-cg-muted hover:text-cg-black"
                }`}
              >
                <CalendarIcon className="h-3.5 w-3.5" />
                Calendrier
              </button>
            </div>
          </div>

      {/* Vue Liste / 2 Colonnes OU Vue Calendrier */}
      {viewMode === "calendar" ? (
        <div className="border border-cg-shellstone bg-cg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                if (calMonth === 0) {
                  setCalMonth(11);
                  setCalYear((y) => y - 1);
                } else setCalMonth((m) => m - 1);
              }}
              className="inline-flex h-8 w-8 items-center justify-center border border-cg-shellstone"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <p className="text-sm font-semibold uppercase text-cg-black">
              {new Date(calYear, calMonth, 1).toLocaleDateString("fr-FR", {
                month: "long",
                year: "numeric",
              })}
            </p>
            <button
              type="button"
              onClick={() => {
                if (calMonth === 11) {
                  setCalMonth(0);
                  setCalYear((y) => y + 1);
                } else setCalMonth((m) => m + 1);
              }}
              className="inline-flex h-8 w-8 items-center justify-center border border-cg-shellstone"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-[10px] font-semibold text-cg-muted uppercase">
            {["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          <div className="mt-2 grid grid-cols-7 gap-2">
            {calendarDays.map((day, i) => {
              if (!day) return <div key={`empty-${i}`} className="min-h-20" />;
              const dateKey = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
              const dayMissions = filteredMissions.filter(
                (m) => m.planned_date === dateKey
              );
              return (
                <div
                  key={day}
                  className="min-h-20 border border-cg-shellstone/70 bg-cg-swan/30 p-1.5"
                >
                  <p className="text-[11px] font-semibold text-cg-muted tabular-nums">
                    {day}
                  </p>
                  <div className="mt-1 space-y-1">
                    {dayMissions.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => openEditModal(m)}
                        className="block w-full truncate bg-cg-royale px-1.5 py-0.5 text-left text-[10px] font-medium text-cg-white"
                      >
                        {m.client_name}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="divide-y divide-cg-shellstone border border-cg-shellstone bg-cg-white">
          {filteredMissions.map((m) => (
            <div
              key={m.id}
              className="flex flex-col justify-between gap-4 bg-cg-white p-5 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`border px-2 py-0.5 text-[10px] font-semibold uppercase ${STATUS_META[m.status].badgeClass}`}
                  >
                    {STATUS_META[m.status].shortLabel}
                  </span>
                  <span className="text-xs font-semibold text-cg-royale">
                    {m.client_name}
                  </span>
                  <span className="text-xs text-cg-muted">• {m.category}</span>
                </div>
                <h2 className="mt-1 truncate text-base font-semibold text-cg-black">
                  {m.title}
                </h2>
                <p className="mt-0.5 text-xs text-cg-muted tabular-nums">
                  {m.planned_date || "Date libre"} • {m.payment_method}
                  {m.notes ? ` — ${m.notes}` : ""}
                </p>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-base font-semibold text-cg-black tabular-nums">
                    {formatEuros(
                      showNet ? applyNetFactor(m.budget_cents) : m.budget_cents
                    )}
                  </p>
                  {m.deposit_cents > 0 && m.deposit_cents < m.budget_cents && (
                    <p className="text-[11px] text-emerald-700 tabular-nums">
                      Acompte :{" "}
                      {formatEuros(
                        showNet
                          ? applyNetFactor(m.deposit_cents)
                          : m.deposit_cents
                      )}
                    </p>
                  )}
                </div>

                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(m)}
                    className="inline-flex h-8 w-8 items-center justify-center border border-cg-shellstone text-cg-ink hover:border-cg-royale"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setMissions((prev) => prev.filter((x) => x.id !== m.id))
                    }
                    className="inline-flex h-8 w-8 items-center justify-center border border-red-200 text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
        </div>
      </div>

      {/* Modale Création / Édition */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-cg-black/70 p-4">
          <div className="w-full max-w-lg border border-cg-shellstone bg-cg-white p-6">
            <div className="flex items-center justify-between border-b border-cg-shellstone pb-3">
              <h2 className="text-lg font-semibold text-cg-black">
                {editingId ? "Modifier la mission" : "Nouvelle mission"}
              </h2>
              <button type="button" onClick={() => setShowModal(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[10px] font-semibold uppercase">
                    Client *
                  </label>
                  <input
                    required
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="mt-1 h-10 w-full border border-cg-shellstone px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase">
                    Catégorie
                  </label>
                  <CustomSelect
                    value={category}
                    onChange={setCategory}
                    className="mt-1"
                    buttonClassName="h-10 px-3 text-sm"
                    options={CATEGORIES.map((c) => ({ value: c, label: c }))}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase">
                  Titre de la mission *
                </label>
                <input
                  required
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 h-10 w-full border border-cg-shellstone px-3 text-sm"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-[10px] font-semibold uppercase">
                    Statut
                  </label>
                  <CustomSelect
                    value={status}
                    onChange={(val) => setStatus(val as MissionStatus)}
                    className="mt-1"
                    buttonClassName="h-10 px-2.5 text-sm"
                    options={[
                      { value: "prospect", label: "Devis" },
                      { value: "en_cours", label: "En cours" },
                      { value: "facturee", label: "Payée" },
                      { value: "annulee", label: "Annulée" },
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase">
                    Budget (€)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={budgetEuros}
                    onChange={(e) => setBudgetEuros(e.target.value)}
                    className="mt-1 h-10 w-full border border-cg-shellstone px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase">
                    Acompte (€)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={depositEuros}
                    onChange={(e) => setDepositEuros(e.target.value)}
                    className="mt-1 h-10 w-full border border-cg-shellstone px-3 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[10px] font-semibold uppercase">
                    Mode de paiement
                  </label>
                  <div className="mt-1 flex gap-1.5">
                    {PAYMENT_METHODS.map((pm) => {
                      const Icon = pm.icon;
                      return (
                        <button
                          key={pm.id}
                          type="button"
                          onClick={() => setPaymentMethod(pm.id)}
                          className={`flex flex-1 items-center justify-center gap-1 border py-2 text-[11px] font-semibold uppercase ${
                            paymentMethod === pm.id
                              ? "border-cg-royale bg-cg-royale text-cg-white"
                              : "border-cg-shellstone text-cg-ink"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          {pm.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase">
                    Date prévue
                  </label>
                  <input
                    type="date"
                    value={plannedDate}
                    onChange={(e) => setPlannedDate(e.target.value)}
                    className="mt-1 h-10 w-full border border-cg-shellstone px-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1 w-full border border-cg-shellstone p-2.5 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="h-10 border border-cg-shellstone px-4 text-xs font-semibold uppercase"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="h-10 bg-cg-royale px-5 text-xs font-semibold text-cg-white uppercase hover:bg-cg-sapphire"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
