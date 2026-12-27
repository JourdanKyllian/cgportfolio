import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  R2_ALLOW_OVERAGE_STORAGE_KEY,
  R2_BUDGET_EUR_STORAGE_KEY,
  R2_BYTES_PER_GB,
  R2_FREE_TIER_BYTES,
  R2_PRICE_PER_GB_EUR,
  R2_PRICE_PER_GB_USD_2027,
  R2_PRICE_PER_GB_USD_LEGACY,
  R2_SETTINGS_UPDATED_EVENT,
  R2_SOFT_CAP_BYTES,
  checkR2UploadAllowed,
  computeEffectiveR2CapBytes,
  computeMonthlyBudgetEurFromGb,
  computeR2PricePerGbEur,
  computeTotalGbFromBudgetEur,
  getR2PricePerGbUsd,
  readAllowR2Overage,
  readR2BudgetEur,
  writeAllowR2Overage,
  writeR2BudgetEur,
} from "@/lib/r2Quota";

describe("r2Quota", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("defines the 10 Go free tier and 9.99 Go safety ceiling in SI bytes", () => {
    expect(R2_FREE_TIER_BYTES).toBe(10_000_000_000);
    expect(R2_SOFT_CAP_BYTES).toBe(9_990_000_000);
    expect(R2_SOFT_CAP_BYTES).toBeLessThan(9_999_000_000);
    expect(R2_SOFT_CAP_BYTES).toBeLessThan(R2_FREE_TIER_BYTES);
  });

  it("defaults allowOverage to false and budget to 0 when unset", () => {
    expect(readAllowR2Overage()).toBe(false);
    expect(readR2BudgetEur()).toBe(0);
  });

  it("persists allowOverage and budget changes and dispatches update event", () => {
    const listener = vi.fn();
    window.addEventListener(R2_SETTINGS_UPDATED_EVENT, listener);

    writeAllowR2Overage(true);
    expect(window.localStorage.getItem(R2_ALLOW_OVERAGE_STORAGE_KEY)).toBe("true");
    expect(readAllowR2Overage()).toBe(true);

    writeR2BudgetEur(10);
    expect(window.localStorage.getItem(R2_BUDGET_EUR_STORAGE_KEY)).toBe("10");
    expect(readR2BudgetEur()).toBe(10);

    // Clamps negative and extreme values
    writeR2BudgetEur(-5);
    expect(readR2BudgetEur()).toBe(0);
    writeR2BudgetEur(5000);
    expect(readR2BudgetEur()).toBe(1000);

    expect(listener).toHaveBeenCalledTimes(4);
    window.removeEventListener(R2_SETTINGS_UPDATED_EVENT, listener);
  });

  it("computes effective cap from monthly budget with 5% safety margin", () => {
    expect(
      computeEffectiveR2CapBytes({ allowOverage: false, monthlyBudgetEur: 10 })
    ).toBe(R2_SOFT_CAP_BYTES);
    expect(
      computeEffectiveR2CapBytes({ allowOverage: true, monthlyBudgetEur: 0 })
    ).toBe(R2_SOFT_CAP_BYTES);

    const capFor10Eur = computeEffectiveR2CapBytes({
      allowOverage: true,
      monthlyBudgetEur: 10,
    });
    const expectedExtra = Math.floor(
      (10 / R2_PRICE_PER_GB_EUR) * 0.95 * R2_BYTES_PER_GB
    );
    expect(capFor10Eur).toBe(R2_FREE_TIER_BYTES + expectedExtra);
    expect(capFor10Eur).toBeGreaterThan(R2_FREE_TIER_BYTES);
  });

  it("converts bidirectionally between monthly budget (€) and total storage (Go)", () => {
    expect(computeMonthlyBudgetEurFromGb(9.99)).toBe(0);
    expect(computeMonthlyBudgetEurFromGb(10)).toBe(0);
    expect(computeTotalGbFromBudgetEur(0)).toBe(9.99);

    const budgetFor100Gb = computeMonthlyBudgetEurFromGb(100);
    expect(budgetFor100Gb).toBeGreaterThan(1);
    const roundTripGb = computeTotalGbFromBudgetEur(budgetFor100Gb);
    expect(Math.abs(roundTripGb - 100)).toBeLessThan(1);
  });

  it("allows uploads strictly up to and including the 9.99 Go cap", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ usedBytes: R2_SOFT_CAP_BYTES - 1000 }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const exact = await checkR2UploadAllowed(1000);
    expect(exact).toEqual({ allowed: true });
    expect(fetchMock).toHaveBeenCalledWith("/api/admin/r2-usage", {
      cache: "no-store",
    });
  });

  it("blocks uploads that would exceed the 9.99 Go cap by even 1 byte", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ usedBytes: R2_SOFT_CAP_BYTES }),
      })
    );

    const res = await checkR2UploadAllowed(1);
    expect(res.allowed).toBe(false);
    expect(res.reason).toMatch(/9,99 Go/);
    expect(res.reason).toMatch(/Réglages/);
  });

  it("allows uploads beyond 10 Go when budget covers it, and blocks past budget ceiling", async () => {
    writeAllowR2Overage(true);
    writeR2BudgetEur(10);
    const cap = computeEffectiveR2CapBytes({
      allowOverage: true,
      monthlyBudgetEur: 10,
    });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ usedBytes: 50 * 1024 * 1024 * 1024 }),
      })
    );
    expect(await checkR2UploadAllowed(1024)).toEqual({ allowed: true });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ usedBytes: cap }),
      })
    );
    const blocked = await checkR2UploadAllowed(1);
    expect(blocked.allowed).toBe(false);
    expect(blocked.reason).toMatch(/10,00 €\/mois/);
  });

  it("treats missing usedBytes field as 0 bytes", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({}),
      })
    );

    const res = await checkR2UploadAllowed(1024);
    expect(res).toEqual({ allowed: true });
  });

  it("fails open when the usage endpoint returns a non-OK status or throws", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false }));
    expect(await checkR2UploadAllowed(1024)).toEqual({ allowed: true });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("Network offline"))
    );
    expect(await checkR2UploadAllowed(1024)).toEqual({ allowed: true });
  });

  it("bascule automatiquement le tarif USD officiel le 1er janvier 2027", () => {
    expect(getR2PricePerGbUsd(new Date("2026-12-31T23:59:59Z"))).toBe(
      R2_PRICE_PER_GB_USD_LEGACY
    );
    expect(getR2PricePerGbUsd(new Date("2027-01-01T00:00:00Z"))).toBe(
      R2_PRICE_PER_GB_USD_2027
    );
    expect(computeR2PricePerGbEur(0.015, 0.92)).toBe(0.0138);
    expect(computeR2PricePerGbEur(0.0185, 0.92)).toBe(0.017);
  });

  it("recalcule dynamiquement budget et capacité avec un tarif personnalisé", () => {
    const eur2027 = computeR2PricePerGbEur(0.0185, 0.92);
    const budgetBefore = computeMonthlyBudgetEurFromGb(500, 0.0138);
    const budgetAfter = computeMonthlyBudgetEurFromGb(500, eur2027);
    expect(budgetAfter).toBeGreaterThan(budgetBefore);
    expect(
      computeEffectiveR2CapBytes(
        { allowOverage: true, monthlyBudgetEur: 10 },
        eur2027
      )
    ).toBeLessThan(
      computeEffectiveR2CapBytes(
        { allowOverage: true, monthlyBudgetEur: 10 },
        0.0138
      )
    );
  });
});
