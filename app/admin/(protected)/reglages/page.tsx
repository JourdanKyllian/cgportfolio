"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  HardDrive,
  Image as ImageIcon,
  RotateCcw,
  Settings,
  ShieldAlert,
  ShieldCheck,
  UserCircle2,
  Users,
  X,
} from "lucide-react";
import {
  AdminProfilePanel,
  AdminUsersManager,
} from "@/components/admin/AdminUsersManager";
import { useAdminSession } from "@/components/admin/AdminSessionContext";
import {
  DEFAULT_USD_TO_EUR_RATE,
  R2_BYTES_PER_GB,
  R2_FREE_TIER_BYTES,
  R2_PRICE_PER_GB_EUR,
  computeEffectiveR2CapBytes,
  computeMonthlyBudgetEurFromGb,
  computeTotalGbFromBudgetEur,
  getR2PricePerGbUsd,
  readAllowR2Overage,
  readR2BudgetEur,
  writeAllowR2Overage,
  writeR2BudgetEur,
} from "@/lib/r2Quota";

const AVG_WEBP_MB = 0.35; // ~350 Ko par photo WebP optimisée
const MAX_SLIDER_GB = 1000;
const MAX_SLIDER_EUR = 15;

interface SavedQuotaState {
  allowOverage: boolean;
  monthlyBudgetEur: number;
  targetGb: number;
}

function formatGo(bytes: number): string {
  const go = bytes / R2_BYTES_PER_GB;
  if (go === 0) return "0 Go";
  if (go < 0.01) return "< 0,01 Go";
  if (go >= 100) return `${go.toFixed(0)} Go`;
  return `${go.toFixed(2).replace(".", ",")} Go`;
}

function formatGbNumber(gb: number): string {
  if (gb >= 100) return `${Math.round(gb)} Go`;
  return `${gb.toFixed(2).replace(".", ",")} Go`;
}

function formatEur(value: number): string {
  if (value <= 0) return "0 €";
  return `${value.toFixed(2).replace(".", ",")} €`;
}

function estimatePhotoCount(gb: number): string {
  const count = Math.floor((gb * 1024) / AVG_WEBP_MB);
  return count.toLocaleString("fr-FR");
}

function parseLocaleFloat(raw: string): number {
  const normalized = raw.replace(/\s+/g, "").replace(",", ".");
  return Number.parseFloat(normalized);
}

type ReglagesTab = "profile" | "r2" | "users";

export default function AdminReglagesPage() {
  const { canAccess } = useAdminSession();
  const canManageSettings = canAccess("reglages");
  const [activeTab, setActiveTab] = useState<ReglagesTab>("profile");
  const effectiveTab: ReglagesTab = canManageSettings ? activeTab : "profile";

  // État réellement enregistré
  const [saved, setSaved] = useState<SavedQuotaState>({
    allowOverage: false,
    monthlyBudgetEur: 0,
    targetGb: 9.99,
  });

  // État brouillon (en cours de réglage)
  const [allowOverage, setAllowOverage] = useState(false);
  const [monthlyBudgetEur, setMonthlyBudgetEur] = useState(0);
  const [targetGb, setTargetGb] = useState(9.99);

  // Champs texte libres (validés au blur ou sur Entrée)
  const [budgetDraft, setBudgetDraft] = useState("0");
  const [gbDraft, setGbDraft] = useState("9,99");

  const [usedBytes, setUsedBytes] = useState(0);
  const [livePricing, setLivePricing] = useState<{
    pricePerGbEur: number;
    pricePerGbUsd: number;
    usdToEurRate: number;
    isLiveFx: boolean;
    nextPriceUsd: number | null;
    nextEffectiveDate: string | null;
  }>({
    pricePerGbEur: R2_PRICE_PER_GB_EUR,
    pricePerGbUsd: getR2PricePerGbUsd(),
    usdToEurRate: DEFAULT_USD_TO_EUR_RATE,
    isLiveFx: false,
    nextPriceUsd: null,
    nextEffectiveDate: null,
  });
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const activePricePerGbEur = livePricing.pricePerGbEur;

  useEffect(() => {
    const timer = setTimeout(() => {
      const savedAllow = readAllowR2Overage();
      const savedBudget = readR2BudgetEur();
      const computedGb =
        savedAllow && savedBudget > 0
          ? computeTotalGbFromBudgetEur(savedBudget)
          : 9.99;

      setSaved({
        allowOverage: savedAllow,
        monthlyBudgetEur: savedBudget,
        targetGb: computedGb,
      });
      setAllowOverage(savedAllow);
      setMonthlyBudgetEur(savedBudget);
      setTargetGb(computedGb);
      setBudgetDraft(String(savedBudget).replace(".", ","));
      setGbDraft(String(computedGb).replace(".", ","));
    }, 0);

    void fetch("/api/admin/r2-usage", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { usedBytes?: number } | null) => {
        if (data && typeof data.usedBytes === "number") {
          setUsedBytes(data.usedBytes);
        }
      })
      .catch(() => null);

    void fetch("/api/admin/r2-pricing")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            pricePerGbEur?: number;
            pricePerGbUsd?: number;
            usdToEurRate?: number;
            isLiveFx?: boolean;
            nextPriceUsd?: number | null;
            nextEffectiveDate?: string | null;
          } | null
        ) => {
          if (data && typeof data.pricePerGbEur === "number") {
            setLivePricing({
              pricePerGbEur: data.pricePerGbEur,
              pricePerGbUsd: data.pricePerGbUsd ?? getR2PricePerGbUsd(),
              usdToEurRate: data.usdToEurRate ?? DEFAULT_USD_TO_EUR_RATE,
              isLiveFx: Boolean(data.isLiveFx),
              nextPriceUsd: data.nextPriceUsd ?? null,
              nextEffectiveDate: data.nextEffectiveDate ?? null,
            });
          }
        }
      )
      .catch(() => null);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!feedback) return;
    const t = setTimeout(() => setFeedback(null), 4500);
    return () => clearTimeout(t);
  }, [feedback]);

  useEffect(() => {
    if (!showConfirmModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowConfirmModal(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showConfirmModal]);

  const applyBudget = (nextBudget: number) => {
    const safeBudget = Number.isFinite(nextBudget)
      ? Math.max(0, Math.min(Math.round(nextBudget * 100) / 100, 1000))
      : 0;

    if (safeBudget <= 0) {
      setAllowOverage(false);
      setMonthlyBudgetEur(0);
      setTargetGb(9.99);
      setBudgetDraft("0");
      setGbDraft("9,99");
      return;
    }

    const computedGb = computeTotalGbFromBudgetEur(
      safeBudget,
      activePricePerGbEur
    );
    setAllowOverage(true);
    setMonthlyBudgetEur(safeBudget);
    setTargetGb(computedGb);
    setBudgetDraft(String(safeBudget).replace(".", ","));
    setGbDraft(String(computedGb).replace(".", ","));
  };

  const applyTargetGb = (nextGb: number) => {
    const safeGb = Number.isFinite(nextGb)
      ? Math.max(0, Math.min(Math.round(nextGb * 100) / 100, 50000))
      : 0;

    if (safeGb < 10) {
      setAllowOverage(false);
      setMonthlyBudgetEur(0);
      setTargetGb(9.99);
      setBudgetDraft("0");
      setGbDraft("9,99");
      return;
    }

    const neededBudget = computeMonthlyBudgetEurFromGb(
      safeGb,
      activePricePerGbEur
    );
    setAllowOverage(true);
    setTargetGb(safeGb);
    setMonthlyBudgetEur(neededBudget);
    setBudgetDraft(String(neededBudget).replace(".", ","));
    setGbDraft(String(safeGb).replace(".", ","));
  };

  const commitBudgetDraft = () => {
    if (!budgetDraft.trim()) {
      applyBudget(0);
      return;
    }
    const parsed = parseLocaleFloat(budgetDraft);
    applyBudget(Number.isNaN(parsed) ? 0 : parsed);
  };

  const commitGbDraft = () => {
    if (!gbDraft.trim()) {
      applyTargetGb(9.99);
      return;
    }
    const parsed = parseLocaleFloat(gbDraft);
    applyTargetGb(Number.isNaN(parsed) ? 9.99 : parsed);
  };

  const handleResetToSaved = () => {
    setAllowOverage(saved.allowOverage);
    setMonthlyBudgetEur(saved.monthlyBudgetEur);
    setTargetGb(saved.targetGb);
    setBudgetDraft(String(saved.monthlyBudgetEur).replace(".", ","));
    setGbDraft(String(saved.targetGb).replace(".", ","));
  };

  const handleConfirmSave = () => {
    writeAllowR2Overage(allowOverage);
    writeR2BudgetEur(monthlyBudgetEur);
    setSaved({ allowOverage, monthlyBudgetEur, targetGb });
    setShowConfirmModal(false);
    setFeedback(
      allowOverage
        ? `Plafond mis à jour : ${formatGbNumber(targetGb)} (~${formatEur(monthlyBudgetEur)}/mois).`
        : "Plafond remis en mode gratuit strict (9,99 Go — 0 €)."
    );
  };

  const isDirty =
    allowOverage !== saved.allowOverage ||
    Math.abs(monthlyBudgetEur - saved.monthlyBudgetEur) >= 0.01;

  const effectiveCapBytes = computeEffectiveR2CapBytes(
    {
      allowOverage,
      monthlyBudgetEur,
    },
    activePricePerGbEur
  );
  const effectiveCapGb = effectiveCapBytes / R2_BYTES_PER_GB;
  const usedPercent = Math.min(
    100,
    Math.round(
      (usedBytes / Math.max(R2_FREE_TIER_BYTES, effectiveCapBytes)) * 1000
    ) / 10
  );

  // Position (%) des repères de la limite actuelle enregistrée sur les curseurs
  const savedBudgetMarkerPct = Math.min(
    100,
    Math.max(0, (saved.monthlyBudgetEur / MAX_SLIDER_EUR) * 100)
  );
  const savedGbMarkerPct = Math.min(
    100,
    Math.max(0, ((saved.allowOverage ? saved.targetGb : 0) / MAX_SLIDER_GB) * 100)
  );

  const presets: { label: string; gb: number }[] = [
    { label: "Gratuit (9,99 Go)", gb: 9.99 },
    { label: "50 Go", gb: 50 },
    { label: "100 Go", gb: 100 },
    { label: "250 Go", gb: 250 },
    { label: "500 Go", gb: 500 },
    { label: "750 Go", gb: 750 },
    { label: "1 To", gb: 1000 },
  ];

  return (
    <div className="w-full space-y-4 lg:-m-10 lg:flex lg:h-screen lg:flex-col lg:overflow-hidden lg:p-6">
      <header className="flex shrink-0 flex-wrap items-end justify-between gap-3 border-b border-cg-shellstone pb-3.5">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.2em] text-cg-sapphire uppercase">
            Administration
          </p>
          <h1 className="mt-1 flex items-center gap-2.5 text-2xl font-semibold text-cg-black">
            <Settings className="h-5 w-5 text-cg-royale" />
            Réglages
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <nav
            aria-label="Sections des réglages"
            className="flex border border-cg-shellstone bg-cg-white"
          >
            <button
              type="button"
              onClick={() => setActiveTab("profile")}
              className={`inline-flex h-9 cursor-pointer items-center gap-2 px-4 text-[11px] font-semibold tracking-[0.12em] uppercase transition-colors ${
                effectiveTab === "profile"
                  ? "bg-cg-royale text-cg-white"
                  : "text-cg-ink hover:bg-cg-swan hover:text-cg-royale"
              }`}
            >
              <UserCircle2 className="h-3.5 w-3.5" />
              Mon profil
            </button>
            {canManageSettings && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab("r2")}
                  className={`inline-flex h-9 cursor-pointer items-center gap-2 border-l border-cg-shellstone px-4 text-[11px] font-semibold tracking-[0.12em] uppercase transition-colors ${
                    effectiveTab === "r2"
                      ? "bg-cg-royale text-cg-white"
                      : "text-cg-ink hover:bg-cg-swan hover:text-cg-royale"
                  }`}
                >
                  <HardDrive className="h-3.5 w-3.5" />
                  Stockage R2
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("users")}
                  className={`inline-flex h-9 cursor-pointer items-center gap-2 border-l border-cg-shellstone px-4 text-[11px] font-semibold tracking-[0.12em] uppercase transition-colors ${
                    effectiveTab === "users"
                      ? "bg-cg-royale text-cg-white"
                      : "text-cg-ink hover:bg-cg-swan hover:text-cg-royale"
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  Utilisateurs &amp; Droits
                </button>
              </>
            )}
          </nav>

          {feedback && (
            <div className="flex items-center gap-2 border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-900">
              <span>{feedback}</span>
              <button type="button" onClick={() => setFeedback(null)}>
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </header>

      {effectiveTab === "profile" ? (
        <AdminProfilePanel />
      ) : effectiveTab === "users" ? (
        <AdminUsersManager />
      ) : (
      <div className="mx-auto w-full max-w-4xl flex-1 space-y-4">
        <section className="overflow-hidden border border-cg-shellstone bg-cg-white">
          {/* Bandeau titre */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-cg-shellstone bg-cg-swan/50 px-5 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center bg-cg-royale text-cg-quicksand">
                <HardDrive className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-cg-black">
                  Protection du quota &amp; Budget Cloudflare R2
                </h2>
                <p className="text-xs text-cg-muted">
                  Déplacez le budget <strong>ou</strong> le stockage voulu :
                  l&apos;autre se calcule automatiquement (10 Go gratuits +{" "}
                  {activePricePerGbEur.toFixed(4).replace(".", ",")} €/Go/mois
                  {" "}soit {String(livePricing.pricePerGbUsd).replace(".", ",")}{" "}
                  ${livePricing.isLiveFx ? ", taux BCE en direct" : ""}, marge 5 %).
                  {livePricing.nextPriceUsd && (
                    <span className="ml-1 font-medium text-amber-800">
                      Bascule auto à{" "}
                      {String(livePricing.nextPriceUsd).replace(".", ",")}{" "}
                      $/Go le 1er janv. 2027.
                    </span>
                  )}
                </p>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 text-[10px] font-semibold tracking-[0.12em] uppercase ${
                allowOverage
                  ? "bg-amber-100 text-amber-900"
                  : "bg-emerald-50 text-emerald-800"
              }`}
            >
              {allowOverage ? (
                <>
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Plafond budget actif
                </>
              ) : (
                <>
                  <ShieldCheck className="h-3.5 w-3.5" />
                  100 % gratuit (0 €)
                </>
              )}
            </span>
          </div>

          <div className="space-y-5 p-5 sm:p-6">
            {/* Résumé en 3 chiffres clés */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="border border-cg-shellstone bg-cg-swan/40 p-4">
                <p className="text-[10px] font-semibold tracking-[0.16em] text-cg-muted uppercase">
                  Budget estimé
                </p>
                <p className="mt-1 text-2xl font-semibold text-cg-royale tabular-nums">
                  {formatEur(monthlyBudgetEur)}
                  <span className="ml-1 text-xs font-medium text-cg-muted">
                    / mois
                  </span>
                </p>
              </div>

              <div className="border border-cg-shellstone bg-cg-swan/40 p-4">
                <p className="text-[10px] font-semibold tracking-[0.16em] text-cg-muted uppercase">
                  Plafond simulé
                </p>
                <p className="mt-1 text-2xl font-semibold text-cg-black tabular-nums">
                  {formatGo(effectiveCapBytes)}
                </p>
              </div>

              <div className="border border-cg-royale bg-cg-royale p-4 text-cg-white">
                <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.16em] text-cg-quicksand uppercase">
                  <ImageIcon className="h-3 w-3" />
                  Capacité WebP
                </p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">
                  ~{estimatePhotoCount(effectiveCapGb)}
                  <span className="ml-1 text-xs font-normal text-cg-white/75">
                    photos
                  </span>
                </p>
              </div>
            </div>

            {/* Raccourcis rapides */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-[10px] font-semibold tracking-[0.14em] text-cg-muted uppercase">
                Paliers :
              </span>
              {presets.map((preset) => {
                const isSelected =
                  preset.gb === 9.99
                    ? !allowOverage
                    : Math.abs(targetGb - preset.gb) < 1;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyTargetGb(preset.gb)}
                    className={`h-8 cursor-pointer border px-2.5 text-[11px] font-semibold transition-colors ${
                      isSelected
                        ? "border-cg-royale bg-cg-royale text-cg-white"
                        : "border-cg-shellstone bg-cg-white text-cg-ink hover:border-cg-royale"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Double simulateur synchronisé Budget ↔ Go */}
            <div className="grid gap-6 border-t border-cg-shellstone pt-5 sm:grid-cols-2">
              {/* Curseur Budget (€/mois) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="r2-budget-input"
                    className="text-xs font-semibold text-cg-black uppercase"
                  >
                    Par budget (€ / mois)
                  </label>
                  <div className="flex items-center border border-cg-shellstone bg-cg-swan/40 px-2 focus-within:border-cg-royale focus-within:bg-cg-white">
                    <input
                      id="r2-budget-input"
                      type="text"
                      inputMode="decimal"
                      value={budgetDraft}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) =>
                        setBudgetDraft(e.target.value.replace(/[^0-9.,]/g, ""))
                      }
                      onBlur={commitBudgetDraft}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          commitBudgetDraft();
                          e.currentTarget.blur();
                        }
                      }}
                      className="h-8 w-16 bg-transparent text-right font-mono text-xs font-semibold text-cg-royale tabular-nums focus:outline-none"
                    />
                    <span className="ml-1 text-xs font-semibold text-cg-muted">
                      €
                    </span>
                  </div>
                </div>

                <div className="relative flex items-center">
                  {isDirty && (
                    <span
                      aria-hidden="true"
                      title={`Limite actuelle : ${formatEur(saved.monthlyBudgetEur)}`}
                      className="pointer-events-none absolute top-1/2 z-10 h-4 w-[2px] -translate-x-1/2 -translate-y-1/2 bg-amber-600"
                      style={{ left: `${savedBudgetMarkerPct}%` }}
                    />
                  )}
                  <input
                    type="range"
                    min={0}
                    max={MAX_SLIDER_EUR}
                    step={0.5}
                    value={Math.min(monthlyBudgetEur, MAX_SLIDER_EUR)}
                    onChange={(e) => applyBudget(Number(e.target.value))}
                    aria-label="Curseur budget mensuel en euros"
                    className="h-2 w-full cursor-pointer appearance-none bg-cg-shellstone/70 accent-cg-royale"
                  />
                </div>

                <div className="relative h-4 text-[10px] text-cg-muted tabular-nums">
                  <span className="absolute top-0 left-0">0 €</span>
                  <span className="absolute top-0 left-[33.33%] -translate-x-1/2">
                    5 €
                  </span>
                  <span className="absolute top-0 left-[66.67%] -translate-x-1/2">
                    10 €
                  </span>
                  <span className="absolute top-0 right-0">15 €</span>
                </div>
              </div>

              {/* Curseur Stockage (Go) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="r2-gb-input"
                    className="text-xs font-semibold text-cg-black uppercase"
                  >
                    Par stockage
                  </label>
                  <div className="flex items-center border border-cg-shellstone bg-cg-swan/40 px-2 focus-within:border-cg-royale focus-within:bg-cg-white">
                    <input
                      id="r2-gb-input"
                      type="text"
                      inputMode="decimal"
                      value={gbDraft}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) =>
                        setGbDraft(e.target.value.replace(/[^0-9.,]/g, ""))
                      }
                      onBlur={commitGbDraft}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          commitGbDraft();
                          e.currentTarget.blur();
                        }
                      }}
                      className="h-8 w-16 bg-transparent text-right font-mono text-xs font-semibold text-cg-royale tabular-nums focus:outline-none"
                    />
                    <span className="ml-1 text-xs font-semibold text-cg-muted">
                      Go
                    </span>
                  </div>
                </div>

                <div className="relative flex items-center">
                  {isDirty && (
                    <span
                      aria-hidden="true"
                      title={`Limite actuelle : ${formatGbNumber(saved.targetGb)}`}
                      className="pointer-events-none absolute top-1/2 z-10 h-4 w-[2px] -translate-x-1/2 -translate-y-1/2 bg-amber-600"
                      style={{ left: `${savedGbMarkerPct}%` }}
                    />
                  )}
                  <input
                    type="range"
                    min={0}
                    max={MAX_SLIDER_GB}
                    step={5}
                    value={Math.min(allowOverage ? targetGb : 0, MAX_SLIDER_GB)}
                    onChange={(e) => applyTargetGb(Number(e.target.value))}
                    aria-label="Curseur stockage maximum en gigaoctets"
                    className="h-2 w-full cursor-pointer appearance-none bg-cg-shellstone/70 accent-cg-royale"
                  />
                </div>

                <div className="relative h-4 text-[10px] text-cg-muted tabular-nums">
                  <span className="absolute top-0 left-0">9,99 Go</span>
                  <span className="absolute top-0 left-[25%] -translate-x-1/2">
                    250 Go
                  </span>
                  <span className="absolute top-0 left-[50%] -translate-x-1/2">
                    500 Go
                  </span>
                  <span className="absolute top-0 left-[75%] -translate-x-1/2">
                    750 Go
                  </span>
                  <span className="absolute top-0 right-0">1 To</span>
                </div>
              </div>
            </div>

            {/* Barre d'utilisation + Validation des modifications */}
            <div className="flex flex-col justify-between gap-4 border-t border-cg-shellstone pt-4 sm:flex-row sm:items-end">
              <div className="flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-cg-muted tabular-nums">
                  <span>
                    Utilisé :{" "}
                    <strong className="text-cg-black">
                      {formatGo(usedBytes)}
                    </strong>
                    {isDirty && (
                      <span className="ml-2 text-amber-700">
                        (limite actuelle :{" "}
                        {formatGbNumber(saved.targetGb)})
                      </span>
                    )}
                  </span>
                  <span>
                    {usedPercent}% de {formatGo(effectiveCapBytes)}
                  </span>
                </div>
                <div className="relative h-2 w-full overflow-hidden bg-cg-shellstone/60">
                  <div
                    className={`h-full transition-all duration-500 ${
                      usedPercent >= 90 ? "bg-red-600" : "bg-cg-royale"
                    }`}
                    style={{
                      width: `${Math.max(usedPercent, usedBytes > 0 ? 2 : 0)}%`,
                    }}
                  />
                  {!allowOverage && (
                    <span
                      aria-hidden="true"
                      title="Plafond strict 9,99 Go"
                      className="absolute inset-y-0 left-[99.9%] w-[2px] bg-red-600"
                    />
                  )}
                </div>
              </div>

              {isDirty && (
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={handleResetToSaved}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-cg-shellstone bg-cg-white px-3 text-[11px] font-semibold tracking-[0.1em] text-cg-ink uppercase transition-colors hover:border-cg-black"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Annuler
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowConfirmModal(true)}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 bg-cg-royale px-4 text-[11px] font-semibold tracking-[0.12em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Mettre à jour
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
      )}

      {/* Modale de confirmation */}
      {showConfirmModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-cg-black/60 p-4 backdrop-blur-[1px]"
          onClick={() => setShowConfirmModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="r2-confirm-title"
        >
          <div
            className="w-full max-w-md border border-cg-shellstone bg-cg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-cg-shellstone bg-cg-royale px-5 py-3.5 text-cg-white">
              <h2
                id="r2-confirm-title"
                className="flex items-center gap-2 text-xs font-semibold tracking-[0.16em] uppercase"
              >
                <AlertTriangle className="h-4 w-4 text-cg-quicksand" />
                Confirmer la modification
              </h2>
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                aria-label="Fermer"
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center text-cg-white/80 hover:text-cg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <p className="text-sm leading-relaxed text-cg-ink">
                Êtes-vous sûr de vouloir modifier votre plafond Cloudflare R2 ?
                Cela impactera votre{" "}
                <strong>capacité de stockage maximale</strong> ainsi que votre{" "}
                <strong>coût mensuel estimé</strong>.
              </p>

              <div className="grid grid-cols-2 gap-3 border border-cg-shellstone bg-cg-swan/50 p-3.5 text-xs">
                <div>
                  <p className="text-[10px] font-semibold tracking-[0.14em] text-cg-muted uppercase">
                    Actuel
                  </p>
                  <p className="mt-1 font-semibold text-cg-ink tabular-nums">
                    {formatGbNumber(saved.targetGb)}
                  </p>
                  <p className="text-cg-muted tabular-nums">
                    {formatEur(saved.monthlyBudgetEur)} / mois
                  </p>
                </div>
                <div className="border-l border-cg-shellstone pl-3">
                  <p className="text-[10px] font-semibold tracking-[0.14em] text-cg-royale uppercase">
                    Nouveau
                  </p>
                  <p className="mt-1 font-semibold text-cg-royale tabular-nums">
                    {formatGbNumber(targetGb)}
                  </p>
                  <p className="text-cg-ink tabular-nums">
                    {formatEur(monthlyBudgetEur)} / mois
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-cg-shellstone pt-4">
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(false)}
                  className="h-9 cursor-pointer border border-cg-shellstone px-4 text-xs font-semibold text-cg-ink uppercase transition-colors hover:border-cg-black"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSave}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 bg-cg-royale px-5 text-xs font-semibold tracking-[0.12em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire"
                >
                  <Check className="h-3.5 w-3.5" />
                  Confirmer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
