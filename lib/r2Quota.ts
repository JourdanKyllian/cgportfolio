/**
 * Cloudflare R2 facture en gigaoctets décimaux (SI : 1 Go = 1 000 000 000 octets),
 * et non en Gio (1024³). Utiliser 10⁹ garantit de ne jamais dépasser les 10 Go gratuits.
 */
export const R2_BYTES_PER_GB = 1_000_000_000;
export const R2_FREE_TIER_BYTES = 10 * R2_BYTES_PER_GB; // 10 Go gratuits (SI)
export const R2_SOFT_CAP_BYTES = 9_990_000_000; // 9,99 Go (marge stricte de 10 Mo avant 10 Go)
/**
 * Grille tarifaire officielle Cloudflare R2 Standard (stockage au-delà de 10 Go gratuits) :
 * - jusqu'au 31/12/2026 (ou 15/03/2027 pour les abonnements existants) : 0,015 $/Go-mois
 * - à partir du 01/01/2027 (nouveaux abonnements) : 0,0185 $/Go-mois
 */
export const R2_PRICE_PER_GB_USD_LEGACY = 0.015;
export const R2_PRICE_PER_GB_USD_2027 = 0.0185;
export const R2_PRICE_INCREASE_DATE_ISO = "2027-01-01T00:00:00.000Z";
export const DEFAULT_USD_TO_EUR_RATE = 0.92;

export function getR2PricePerGbUsd(date: Date = new Date()): number {
  const cutoff = new Date(R2_PRICE_INCREASE_DATE_ISO).getTime();
  return date.getTime() >= cutoff
    ? R2_PRICE_PER_GB_USD_2027
    : R2_PRICE_PER_GB_USD_LEGACY;
}

export function computeR2PricePerGbEur(
  priceUsd: number = getR2PricePerGbUsd(),
  usdToEurRate: number = DEFAULT_USD_TO_EUR_RATE
): number {
  const safeUsd = Number.isFinite(priceUsd) && priceUsd > 0 ? priceUsd : R2_PRICE_PER_GB_USD_LEGACY;
  const safeRate =
    Number.isFinite(usdToEurRate) && usdToEurRate > 0
      ? usdToEurRate
      : DEFAULT_USD_TO_EUR_RATE;
  return Math.round(safeUsd * safeRate * 10000) / 10000;
}

/** Tarif estimatif par défaut Cloudflare R2 au-delà des 10 Go gratuits (en €/Go/mois). */
export const R2_PRICE_PER_GB_EUR = 0.014;

export const R2_ALLOW_OVERAGE_STORAGE_KEY = "cg_r2_allow_overage";
export const R2_BUDGET_EUR_STORAGE_KEY = "cg_r2_budget_eur";
export const R2_SETTINGS_UPDATED_EVENT = "cg:r2-settings-updated";

export interface R2QuotaSettings {
  readonly allowOverage: boolean;
  /** Budget mensuel max autorisé en euros (0 = strictement gratuit, plafond 9,99 Go). */
  readonly monthlyBudgetEur: number;
}

export function computeEffectiveR2CapBytes(
  settings: R2QuotaSettings,
  pricePerGbEur: number = R2_PRICE_PER_GB_EUR
): number {
  if (!settings.allowOverage || settings.monthlyBudgetEur <= 0) {
    return R2_SOFT_CAP_BYTES;
  }
  const safePrice = pricePerGbEur > 0 ? pricePerGbEur : R2_PRICE_PER_GB_EUR;
  const extraGb = settings.monthlyBudgetEur / safePrice;
  // Marge de sécurité de 5 % sur la capacité payante estimée
  const safeExtraBytes = Math.floor(extraGb * 0.95 * R2_BYTES_PER_GB);
  return R2_FREE_TIER_BYTES + safeExtraBytes;
}

/**
 * Calcule le budget mensuel estimé (€/mois) nécessaire pour stocker `totalGb` Go
 * sur Cloudflare R2 (10 Go gratuits + marge de sécurité de 5 % incluse).
 */
export function computeMonthlyBudgetEurFromGb(
  totalGb: number,
  pricePerGbEur: number = R2_PRICE_PER_GB_EUR
): number {
  if (!Number.isFinite(totalGb) || totalGb <= 10) return 0;
  const safePrice = pricePerGbEur > 0 ? pricePerGbEur : R2_PRICE_PER_GB_EUR;
  const extraGb = totalGb - 10;
  const rawCost = (extraGb / 0.95) * safePrice;
  return Math.round(rawCost * 100) / 100;
}

/**
 * Calcule la capacité totale estimée (Go) obtenue pour un budget mensuel donné (€/mois).
 */
export function computeTotalGbFromBudgetEur(
  budgetEur: number,
  pricePerGbEur: number = R2_PRICE_PER_GB_EUR
): number {
  if (!Number.isFinite(budgetEur) || budgetEur <= 0) return 9.99;
  const safePrice = pricePerGbEur > 0 ? pricePerGbEur : R2_PRICE_PER_GB_EUR;
  const extraGb = (budgetEur / safePrice) * 0.95;
  return Math.round((10 + extraGb) * 10) / 10;
}

export function readAllowR2Overage(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(R2_ALLOW_OVERAGE_STORAGE_KEY) === "true";
}

export function readR2BudgetEur(): number {
  if (typeof window === "undefined") return 0;
  const raw = Number.parseFloat(
    window.localStorage.getItem(R2_BUDGET_EUR_STORAGE_KEY) ?? "0"
  );
  if (!Number.isFinite(raw) || raw < 0) return 0;
  return Math.min(raw, 1000);
}

export function readR2QuotaSettings(): R2QuotaSettings {
  return {
    allowOverage: readAllowR2Overage(),
    monthlyBudgetEur: readR2BudgetEur(),
  };
}

export function writeAllowR2Overage(allow: boolean): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    R2_ALLOW_OVERAGE_STORAGE_KEY,
    allow ? "true" : "false"
  );
  window.dispatchEvent(new Event(R2_SETTINGS_UPDATED_EVENT));
}

export function writeR2BudgetEur(budgetEur: number): void {
  if (typeof window === "undefined") return;
  const safe = Number.isFinite(budgetEur) ? Math.max(0, Math.min(budgetEur, 1000)) : 0;
  window.localStorage.setItem(R2_BUDGET_EUR_STORAGE_KEY, String(safe));
  window.dispatchEvent(new Event(R2_SETTINGS_UPDATED_EVENT));
}

export async function checkR2UploadAllowed(additionalBytes: number): Promise<{
  allowed: boolean;
  reason?: string;
}> {
  const settings = readR2QuotaSettings();
  const capBytes = computeEffectiveR2CapBytes(settings);

  try {
    const res = await fetch("/api/admin/r2-usage", { cache: "no-store" });
    if (!res.ok) return { allowed: true };
    const data = (await res.json()) as { usedBytes?: number };
    const usedBytes = typeof data.usedBytes === "number" ? data.usedBytes : 0;

    if (usedBytes + additionalBytes > capBytes) {
      const capGo = (capBytes / R2_BYTES_PER_GB)
        .toFixed(2)
        .replace(".", ",");
      return {
        allowed: false,
        reason:
          settings.allowOverage && settings.monthlyBudgetEur > 0
            ? `Transfert annulé : le plafond lié à votre budget de ${settings.monthlyBudgetEur.toFixed(2).replace(".", ",")} €/mois (${capGo} Go) serait dépassé. Ajustez votre budget dans Réglages.`
            : "Transfert annulé : le plafond de sécurité de 9,99 Go sur Cloudflare R2 serait dépassé. Débloquez la limite dans Réglages si nécessaire.",
      };
    }
  } catch {
    // Si l'endpoint est temporairement indisponible, ne pas bloquer l'aperçu local
  }

  return { allowed: true };
}
