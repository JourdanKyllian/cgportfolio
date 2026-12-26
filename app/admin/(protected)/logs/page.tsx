"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, History, RefreshCw } from "lucide-react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { CustomSelect } from "@/components/ui/CustomSelect";
import type { ActivityLog } from "@/types";

export default function AdminLogsPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [entityFilter, setEntityFilter] = useState<string>("ALL");
  const [ascending, setAscending] = useState(false);

  const loadLogs = async () => {
    setIsLoading(true);
    if (!isSupabaseConfigured() || !supabase) {
      setLogs([]);
      setIsLoading(false);
      return;
    }

    const { data } = await supabase
      .from("admin_activity_logs")
      .select("*")
      .order("created_at", { ascending })
      .limit(50);

    setLogs((data as ActivityLog[] | null) ?? []);
    setIsLoading(false);
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      if (!isSupabaseConfigured() || !supabase) {
        if (active) {
          setLogs([]);
          setIsLoading(false);
        }
        return;
      }
      const { data } = await supabase
        .from("admin_activity_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50);
      if (active) {
        setLogs((data as ActivityLog[] | null) ?? []);
        setIsLoading(false);
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, []);

  const visibleLogs = useMemo(() => {
    const filtered =
      entityFilter === "ALL"
        ? logs
        : logs.filter((l) => l.entity_type === entityFilter);
    return [...filtered].sort((a, b) =>
      ascending
        ? a.created_at.localeCompare(b.created_at)
        : b.created_at.localeCompare(a.created_at)
    );
  }, [logs, entityFilter, ascending]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-cg-royale uppercase">
            Traçabilité
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-cg-black sm:text-3xl">
            Journal d&apos;activité (Logs)
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <CustomSelect
            value={entityFilter}
            onChange={setEntityFilter}
            className="w-44"
            buttonClassName="h-9 px-3 text-xs font-semibold uppercase"
            options={[
              { value: "ALL", label: "Toutes entités" },
              { value: "Reportage", label: "Reportage" },
              { value: "Configuration", label: "Configuration" },
              { value: "Authentification", label: "Authentification" },
            ]}
          />

          <button
            type="button"
            onClick={() => setAscending((p) => !p)}
            className="inline-flex h-9 items-center gap-1.5 border border-cg-shellstone bg-cg-white px-3 text-xs font-semibold uppercase hover:border-cg-royale"
          >
            {ascending ? (
              <ArrowUp className="h-3.5 w-3.5" />
            ) : (
              <ArrowDown className="h-3.5 w-3.5" />
            )}
            Date
          </button>

          <button
            type="button"
            onClick={loadLogs}
            className="inline-flex h-9 items-center gap-1.5 bg-cg-royale px-3.5 text-xs font-semibold text-cg-white uppercase hover:bg-cg-sapphire"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Actualiser
          </button>
        </div>
      </div>

      <div className="divide-y divide-cg-shellstone border border-cg-shellstone bg-cg-white">
        {isLoading ? (
          <div className="p-8 text-center text-xs text-cg-muted uppercase">
            Chargement des logs…
          </div>
        ) : (
          visibleLogs.map((log) => (
            <div
              key={log.id}
              className="flex flex-col justify-between gap-2 px-5 py-4 sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-3">
                <History className="h-4 w-4 shrink-0 text-cg-royale" />
                <div>
                  <p className="text-sm font-medium text-cg-black">
                    <span className="font-semibold text-cg-royale">
                      [{log.action}]
                    </span>{" "}
                    {log.entity_type} — {log.entity_label}
                  </p>
                  <p className="text-xs text-cg-muted">Par {log.actor}</p>
                </div>
              </div>
              <span className="text-xs text-cg-muted tabular-nums">
                {new Date(log.created_at).toLocaleString("fr-FR")}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
