import { NextResponse } from "next/server";
import {
  DEFAULT_USD_TO_EUR_RATE,
  R2_PRICE_INCREASE_DATE_ISO,
  R2_PRICE_PER_GB_USD_2027,
  computeR2PricePerGbEur,
  getR2PricePerGbUsd,
} from "@/lib/r2Quota";

export interface R2PricingResponse {
  readonly pricePerGbUsd: number;
  readonly usdToEurRate: number;
  readonly pricePerGbEur: number;
  readonly isLiveFx: boolean;
  readonly nextPriceUsd: number | null;
  readonly nextEffectiveDate: string | null;
  readonly fxUpdatedAt: string | null;
}

/**
 * Retourne le tarif Cloudflare R2 Standard actuel converti en euros :
 * - Grille USD officielle avec bascule automatique au 1er janvier 2027 (0,015 $ → 0,0185 $ / Go-mois).
 * - Taux de change USD → EUR réel via l'API publique BCE/Frankfurter (cache 24h, fallback sûr).
 */
export async function GET() {
  const now = new Date();
  const pricePerGbUsd = getR2PricePerGbUsd(now);
  const hasUpcomingIncrease = pricePerGbUsd < R2_PRICE_PER_GB_USD_2027;

  let usdToEurRate = DEFAULT_USD_TO_EUR_RATE;
  let isLiveFx = false;
  let fxUpdatedAt: string | null = null;

  try {
    const res = await fetch(
      "https://api.frankfurter.app/latest?from=USD&to=EUR",
      { next: { revalidate: 86400 } }
    );
    if (res.ok) {
      const data = (await res.json()) as {
        rates?: { EUR?: number };
        date?: string;
      };
      const rate = data.rates?.EUR;
      if (typeof rate === "number" && Number.isFinite(rate) && rate > 0) {
        usdToEurRate = rate;
        isLiveFx = true;
        fxUpdatedAt = typeof data.date === "string" ? data.date : null;
      }
    }
  } catch {
    // Fallback silencieux sur DEFAULT_USD_TO_EUR_RATE si l'API de change est indisponible
  }

  const pricePerGbEur = computeR2PricePerGbEur(pricePerGbUsd, usdToEurRate);

  const payload: R2PricingResponse = {
    pricePerGbUsd,
    usdToEurRate,
    pricePerGbEur,
    isLiveFx,
    nextPriceUsd: hasUpcomingIncrease ? R2_PRICE_PER_GB_USD_2027 : null,
    nextEffectiveDate: hasUpcomingIncrease ? R2_PRICE_INCREASE_DATE_ISO : null,
    fxUpdatedAt,
  };

  return NextResponse.json(payload);
}
