"use client";

import { useEffect, useState } from "react";
import { HardDrive } from "lucide-react";
import {
  R2_BYTES_PER_GB,
  R2_FREE_TIER_BYTES,
  R2_SETTINGS_UPDATED_EVENT,
  computeEffectiveR2CapBytes,
  readAllowR2Overage,
  readR2BudgetEur,
} from "@/lib/r2Quota";

interface R2UsageState {
  usedBytes: number;
  limitBytes: number;
  objectCount: number;
  mode: "preview" | "configured" | "live";
}

function formatGo(bytes: number): string {
  const go = bytes / R2_BYTES_PER_GB;
  if (go === 0) return "0 Go";
  if (go < 0.01) return "< 0,01 Go";
  return `${go.toFixed(go >= 100 ? 0 : 2).replace(".", ",")} Go`;
}

export function R2QuotaWidget({ collapsed }: { readonly collapsed: boolean }) {
  const [usage, setUsage] = useState<R2UsageState>({
    usedBytes: 0,
    limitBytes: R2_FREE_TIER_BYTES,
    objectCount: 0,
    mode: "preview",
  });
  const [allowOverage, setAllowOverage] = useState(false);
  const [budgetEur, setBudgetEur] = useState(0);

  useEffect(() => {
    let active = true;

    const syncOverage = () => {
      if (active) {
        setAllowOverage(readAllowR2Overage());
        setBudgetEur(readR2BudgetEur());
      }
    };
    const timer = setTimeout(syncOverage, 0);
    window.addEventListener(R2_SETTINGS_UPDATED_EVENT, syncOverage);

    const loadUsage = async () => {
      try {
        const res = await fetch("/api/admin/r2-usage", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as Partial<R2UsageState>;
        if (!active) return;
        setUsage({
          usedBytes: typeof data.usedBytes === "number" ? data.usedBytes : 0,
          limitBytes:
            typeof data.limitBytes === "number" && data.limitBytes > 0
              ? data.limitBytes
              : R2_FREE_TIER_BYTES,
          objectCount:
            typeof data.objectCount === "number" ? data.objectCount : 0,
          mode: data.mode ?? "preview",
        });
      } catch {
        // Silencieux en mode hors ligne
      }
    };
    void loadUsage();

    return () => {
      active = false;
      clearTimeout(timer);
      window.removeEventListener(R2_SETTINGS_UPDATED_EVENT, syncOverage);
    };
  }, []);

  const effectiveCapBytes = computeEffectiveR2CapBytes({
    allowOverage,
    monthlyBudgetEur: budgetEur,
  });
  const displayLimitBytes = Math.max(usage.limitBytes, effectiveCapBytes);

  const percent = Math.min(
    100,
    Math.round((usage.usedBytes / displayLimitBytes) * 1000) / 10
  );

  const barColor =
    percent >= 90
      ? "bg-red-600"
      : percent >= 75
        ? "bg-amber-500"
        : "bg-cg-royale";

  if (collapsed) {
    return (
      <div
        title={`Stockage R2 : ${formatGo(usage.usedBytes)} / 10 Go (${percent}%)`}
        className="flex items-center justify-center border border-cg-shellstone bg-cg-swan/60 p-2 text-cg-royale"
      >
        <HardDrive className="h-4 w-4" />
      </div>
    );
  }

  return (
    <div className="border border-cg-shellstone bg-cg-swan/60 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.14em] text-cg-royale uppercase">
          <HardDrive className="h-3.5 w-3.5 shrink-0" />
          Stockage R2
        </span>
        <span className="text-[10px] font-semibold text-cg-muted tabular-nums">
          {percent}%
        </span>
      </div>

      <div className="relative mt-2 h-1.5 w-full overflow-hidden bg-cg-shellstone/60">
        <div
          className={`h-full transition-all duration-500 ${barColor}`}
          style={{ width: `${Math.max(percent, usage.usedBytes > 0 ? 2 : 0)}%` }}
        />
        {!allowOverage && (
          <span
            aria-hidden="true"
            title="Plafond bloqué à 9,99 Go"
            className="absolute inset-y-0 left-[99.9%] w-[1.5px] bg-red-600"
          />
        )}
      </div>

      <div className="mt-1.5 flex items-center justify-between text-[10px] text-cg-muted tabular-nums">
        <span>
          {formatGo(usage.usedBytes)} / {formatGo(displayLimitBytes)}
        </span>
        <span>
          {allowOverage && budgetEur > 0 ? `${budgetEur} €/m` : "Max 9,99 Go"}
        </span>
      </div>
    </div>
  );
}
