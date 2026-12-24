"use client";

import { useEffect, useState } from "react";
import { Calendar, Mail, MapPin, Phone, Trash2 } from "lucide-react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { CustomSelect } from "@/components/ui/CustomSelect";
import type { ContactRequest, ContactRequestStatus } from "@/types";

const DEMO_REQUESTS: ContactRequest[] = [
  {
    id: 1,
    user_id: "demo",
    ticket_id: "CG-84A2K",
    service_slug: "concours",
    service_label: "Photographie — Concours Équestres (CSO, Dressage, CCE)",
    preferred_date: "Du 22 Mai 2026 au 24 Mai 2026 (3 jours)",
    preferred_slot: "Journées complètes",
    client_name: "Haras de Saint-Lô",
    client_email: "communication@haras-saintlo.fr",
    client_phone: "+33 6 12 34 56 78",
    location: "Pôle Hippique de Saint-Lô",
    message: "Nous souhaitons une couverture photo complète du Grand Prix ainsi que quelques séquences pour nos réseaux sociaux.",
    status: "nouveau",
    created_at: "2026-05-10T09:15:00Z",
  },
  {
    id: 2,
    user_id: "demo",
    ticket_id: "CG-51M9P",
    service_slug: "elevages-haras",
    service_label: "Vidéo — Film de Présentation Haras & Écurie",
    preferred_date: "04 Juin 2026",
    preferred_slot: "09:00 — 10:30",
    client_name: "Camille Laurent",
    client_email: "camille@ecurie-normandie.fr",
    client_phone: "",
    location: "Deauville",
    message: "Film court pour notre nouveau site web et dossier sponsors saison 2026.",
    status: "planifie",
    created_at: "2026-05-08T14:30:00Z",
  },
];

const STATUS_OPTIONS: { value: ContactRequestStatus; label: string }[] = [
  { value: "nouveau", label: "Nouveau" },
  { value: "en_cours", label: "En cours" },
  { value: "planifie", label: "Planifié" },
  { value: "archive", label: "Archivé" },
];

export default function AdminDemandesPage() {
  const [requests, setRequests] = useState<ContactRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");

  useEffect(() => {
    const load = async () => {
      if (!isSupabaseConfigured() || !supabase) {
        setRequests(DEMO_REQUESTS);
        setIsLoading(false);
        return;
      }
      const { data } = await supabase
        .from("contact_requests")
        .select("*")
        .eq("user_id", process.env.NEXT_PUBLIC_PORTFOLIO_USER_ID)
        .order("created_at", { ascending: false });

      if (data) setRequests(data as ContactRequest[]);
      setIsLoading(false);
    };
    void load();
  }, []);

  const updateStatus = async (id: number, status: ContactRequestStatus) => {
    if (!supabase) return;
    const { error } = await supabase
      .from("contact_requests")
      .update({ status })
      .eq("id", id);

    if (!error) {
      setRequests((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status } : r))
      );
    }
  };

  const deleteRequest = async (id: number) => {
    if (!supabase) return;
    const { error } = await supabase.from("contact_requests").delete().eq("id", id);
    if (!error) {
      setRequests((prev) => prev.filter((r) => r.id !== id));
    }
  };

  const filtered = requests.filter(
    (r) => statusFilter === "all" || r.status === statusFilter
  );

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-cg-sapphire uppercase">
            Relation Client
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-cg-black sm:text-3xl">
            Demandes de Contact &amp; RDV
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`h-9 px-3.5 text-[11px] font-semibold uppercase ${
              statusFilter === "all"
                ? "bg-cg-royale text-cg-white"
                : "border border-cg-shellstone bg-cg-white text-cg-ink"
            }`}
          >
            Toutes ({requests.length})
          </button>
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setStatusFilter(opt.value)}
              className={`h-9 px-3.5 text-[11px] font-semibold uppercase ${
                statusFilter === opt.value
                  ? "bg-cg-royale text-cg-white"
                  : "border border-cg-shellstone bg-cg-white text-cg-ink"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="border border-cg-shellstone bg-cg-white p-12 text-center text-xs text-cg-muted uppercase">
          Chargement des demandes…
        </div>
      ) : filtered.length === 0 ? (
        <div className="border border-cg-shellstone bg-cg-white p-12 text-center text-sm text-cg-muted">
          Aucune demande enregistrée pour ce filtre.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((req) => (
            <div
              key={req.id}
              className="border border-cg-shellstone bg-cg-white p-6"
            >
              <div className="flex flex-col justify-between gap-4 border-b border-cg-shellstone/60 pb-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="bg-cg-black px-2 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-cg-quicksand uppercase tabular-nums">
                      {req.ticket_id}
                    </span>
                    <span className="text-sm font-semibold text-cg-black">
                      {req.client_name}
                    </span>
                    <span className="text-xs text-cg-sapphire">
                      • {req.service_label}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-cg-muted">
                    <a
                      href={`mailto:${req.client_email}`}
                      className="inline-flex items-center gap-1.5 hover:text-cg-royale"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      {req.client_email}
                    </a>
                    {req.client_phone && (
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Phone className="h-3.5 w-3.5" />
                        {req.client_phone}
                      </span>
                    )}
                    {req.location && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5" />
                        {req.location}
                      </span>
                    )}
                    {req.preferred_date && (
                      <span className="inline-flex items-center gap-1.5 font-medium text-cg-ink tabular-nums">
                        <Calendar className="h-3.5 w-3.5 text-cg-sapphire" />
                        {req.preferred_date} ({req.preferred_slot})
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <CustomSelect
                    value={req.status}
                    onChange={(val) =>
                      updateStatus(req.id, val as ContactRequestStatus)
                    }
                    className="w-36"
                    buttonClassName="h-9 px-3 text-xs font-semibold uppercase bg-cg-swan/50"
                    options={STATUS_OPTIONS}
                  />

                  <button
                    type="button"
                    onClick={() => deleteRequest(req.id)}
                    aria-label="Supprimer la demande"
                    className="inline-flex h-9 w-9 items-center justify-center border border-red-200 text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {req.message && (
                <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-cg-ink">
                  {req.message}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
