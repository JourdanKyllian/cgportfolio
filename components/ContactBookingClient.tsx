"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Script from "next/script";
import Link from "next/link";
import {
  ArrowRight,
  CalendarRange,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import {
  DEFAULT_CONTACT_SUBJECT,
  PRESTATION_CATEGORIES,
} from "@/lib/data/prestationsCatalog";
import {
  getContactChallenge,
  sendContactRequest,
  type ContactChallenge,
} from "@/app/actions/sendContactRequest";

interface StudioInfo {
  readonly name: string;
  readonly email: string;
  readonly phone: string;
  readonly location: string;
  readonly instagram: string;
}

interface ContactBookingClientProps {
  readonly timeSlots: readonly string[];
  readonly studio: StudioInfo;
  readonly initialSubject: string;
  readonly initialSubjectNote: string;
}

const WEEKDAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"] as const;
const MONTH_NAMES = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
] as const;

function toDateKey(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function formatDateKey(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  if (!y || !m || !d) return key;
  return `${String(d).padStart(2, "0")} ${MONTH_NAMES[m - 1]} ${y}`;
}

function countDaysInclusive(startKey: string, endKey: string): number {
  const start = new Date(`${startKey}T00:00:00`);
  const end = new Date(`${endKey}T00:00:00`);
  const diff = Math.round((end.getTime() - start.getTime()) / 86_400_000);
  return Math.max(1, diff + 1);
}

function buildCalendarDays(year: number, monthIndex: number): (number | null)[] {
  const firstDay = new Date(year, monthIndex, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < startOffset; i += 1) cells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) cells.push(day);
  return cells;
}

async function solvePow(salt: string, difficulty: number): Promise<string> {
  const prefix = "0".repeat(difficulty);
  const encoder = new TextEncoder();
  let nonce = 0;
  while (true) {
    const data = encoder.encode(`${salt}:${nonce}`);
    const digest = await crypto.subtle.digest("SHA-256", data);
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    if (hex.startsWith(prefix)) return String(nonce);
    nonce += 1;
  }
}

export function ContactBookingClient({
  timeSlots,
  studio,
  initialSubject,
  initialSubjectNote,
}: ContactBookingClientProps) {
  const [selectedSubject, setSelectedSubject] = useState<string>(initialSubject);
  const [subjectOpen, setSubjectOpen] = useState(false);
  const subjectRef = useRef<HTMLDivElement>(null);

  const [viewYear, setViewYear] = useState(2026);
  const [viewMonth, setViewMonth] = useState(4);
  const [isMultiDay, setIsMultiDay] = useState(false);
  const [rangeStart, setRangeStart] = useState<string | null>(null);
  const [rangeEnd, setRangeEnd] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [locationInput, setLocationInput] = useState("");
  const [message, setMessage] = useState(initialSubjectNote);
  const [honeypot, setHoneypot] = useState("");

  const [challenge, setChallenge] = useState<ContactChallenge | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [ticketId, setTicketId] = useState<string | null>(null);

  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || "";
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    void getContactChallenge().then(setChallenge).catch(() => null);
  }, []);

  useEffect(() => {
    if (!subjectOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (subjectRef.current && !subjectRef.current.contains(e.target as Node)) {
        setSubjectOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSubjectOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onEsc);
    };
  }, [subjectOpen]);

  const calendarCells = useMemo(
    () => buildCalendarDays(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const formattedDateLabel = useMemo(() => {
    if (!rangeStart) return "Aucune date sélectionnée";
    if (!isMultiDay || !rangeEnd || rangeEnd === rangeStart) {
      return formatDateKey(rangeStart);
    }
    const daysCount = countDaysInclusive(rangeStart, rangeEnd);
    return `Du ${formatDateKey(rangeStart)} au ${formatDateKey(rangeEnd)} (${daysCount} jours)`;
  }, [isMultiDay, rangeStart, rangeEnd]);

  const handleToggleMultiDay = (checked: boolean) => {
    setIsMultiDay(checked);
    if (!checked) setRangeEnd(null);
  };

  const handleDayClick = (day: number) => {
    const clickedKey = toDateKey(viewYear, viewMonth, day);

    if (!isMultiDay) {
      // Clic sur le jour déjà sélectionné -> désélectionne
      setRangeStart((prev) => (prev === clickedKey ? null : clickedKey));
      setRangeEnd(null);
      return;
    }

    if (!rangeStart) {
      setRangeStart(clickedKey);
      setRangeEnd(null);
      return;
    }

    if (!rangeEnd) {
      if (clickedKey === rangeStart) {
        setRangeStart(null);
      } else if (clickedKey < rangeStart) {
        setRangeEnd(rangeStart);
        setRangeStart(clickedKey);
      } else {
        setRangeEnd(clickedKey);
      }
      return;
    }

    // Si une plage complète existe déjà, cliquer sur une borne la retire ou démarre une nouvelle sélection
    if (clickedKey === rangeStart || clickedKey === rangeEnd) {
      setRangeStart(null);
      setRangeEnd(null);
      return;
    }

    setRangeStart(clickedKey);
    setRangeEnd(null);
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorText(null);
    setIsSubmitting(true);

    try {
      const activeChallenge = challenge ?? (await getContactChallenge());
      const nonce = await solvePow(
        activeChallenge.salt,
        activeChallenge.difficulty
      );

      const formData = new FormData();
      formData.set("company_tax_id", honeypot);
      formData.set("pow_salt", activeChallenge.salt);
      formData.set("pow_ts", String(activeChallenge.ts));
      formData.set("pow_difficulty", String(activeChallenge.difficulty));
      formData.set("pow_sig", activeChallenge.sig);
      formData.set("pow_nonce", nonce);

      formData.set(
        "service_slug",
        selectedSubject === DEFAULT_CONTACT_SUBJECT ? "autre" : "prestation"
      );
      formData.set("service_label", selectedSubject);
      formData.set("preferred_date", rangeStart ? formattedDateLabel : "Non précisée");
      formData.set(
        "preferred_slot",
        !rangeStart
          ? "Non précisé"
          : isMultiDay && rangeEnd
            ? "Journées complètes"
            : selectedSlot ?? "Non précisé"
      );
      formData.set("client_name", fullName);
      formData.set("client_email", email);
      formData.set("client_phone", phone);
      formData.set("location", locationInput);
      formData.set("message", message);

      if (turnstileSiteKey && formRef.current) {
        const turnstileField = formRef.current.querySelector<HTMLInputElement>(
          'input[name="cf-turnstile-response"]'
        );
        if (turnstileField?.value) {
          formData.set("cf_turnstile_response", turnstileField.value);
        }
      }

      const result = await sendContactRequest(formData);
      if (!result.success) {
        setErrorText(
          result.error || "Une erreur est survenue lors de l'envoi."
        );
        void getContactChallenge().then(setChallenge).catch(() => null);
      } else {
        setTicketId(result.ticketId ?? "CG-OK");
      }
    } catch {
      setErrorText("Impossible d'envoyer la demande pour le moment.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-cg-white pt-20">
      <section className="mx-auto max-w-7xl px-5 py-6 sm:px-8 sm:py-8 lg:px-10">
        {/* En-tête minimal sans bandeau massif */}
        <div className="mb-6 flex flex-col justify-between gap-2 border-b border-cg-shellstone pb-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.22em] text-cg-royale uppercase">
              Studio CG Audiovisuel
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-cg-black sm:text-3xl">
              Contact &amp; Réservation
            </h1>
          </div>
          <p className="text-xs text-cg-muted">
            Réponse sous 24h ouvrées •{" "}
            <Link
              href="/prestations"
              className="font-semibold text-cg-royale hover:text-cg-sapphire"
            >
              Voir nos prestations →
            </Link>
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Colonne gauche : Calendrier optionnel + Coordonnées */}
          <div className="space-y-5 lg:col-span-5">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-semibold tracking-[0.16em] text-cg-royale uppercase">
                  Date(s) souhaitée(s){" "}
                  <span className="font-normal text-cg-muted lowercase">
                    (optionnel)
                  </span>
                </h2>

                <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-cg-ink select-none">
                  <input
                    type="checkbox"
                    checked={isMultiDay}
                    onChange={(e) => handleToggleMultiDay(e.target.checked)}
                    className="h-3.5 w-3.5 accent-cg-royale"
                  />
                  <CalendarRange className="h-3.5 w-3.5 text-cg-royale" />
                  Plusieurs jours
                </label>
              </div>

              <div className="mt-2.5 border border-cg-shellstone bg-cg-swan/50 p-4">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={handlePrevMonth}
                    aria-label="Mois précédent"
                    className="inline-flex h-8 w-8 items-center justify-center border border-cg-shellstone bg-cg-white text-cg-ink hover:border-cg-royale"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <p className="text-sm font-semibold text-cg-black">
                    {MONTH_NAMES[viewMonth]} {viewYear}
                  </p>
                  <button
                    type="button"
                    onClick={handleNextMonth}
                    aria-label="Mois suivant"
                    className="inline-flex h-8 w-8 items-center justify-center border border-cg-shellstone bg-cg-white text-cg-ink hover:border-cg-royale"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-2.5 grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-cg-muted uppercase">
                  {WEEKDAYS.map((day) => (
                    <div key={day} className="py-1">
                      {day}
                    </div>
                  ))}
                </div>

                <div className="mt-1 grid grid-cols-7 gap-1">
                  {calendarCells.map((day, idx) => {
                    if (day === null) {
                      return <div key={`empty-${idx}`} className="h-8" />;
                    }
                    const key = toDateKey(viewYear, viewMonth, day);
                    const isStart = rangeStart !== null && key === rangeStart;
                    const isEnd =
                      isMultiDay && rangeEnd !== null && key === rangeEnd;
                    const isInRange =
                      isMultiDay &&
                      rangeStart !== null &&
                      rangeEnd !== null &&
                      key > rangeStart &&
                      key < rangeEnd;

                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => handleDayClick(day)}
                        className={`h-8 text-xs font-medium tabular-nums transition-colors ${
                          isStart || isEnd
                            ? "bg-cg-royale font-semibold text-cg-white"
                            : isInRange
                              ? "bg-cg-royale/15 font-semibold text-cg-royale"
                              : "bg-cg-white text-cg-ink hover:bg-cg-shellstone/50"
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>

                {(!isMultiDay || !rangeEnd) && (
                  <div className="mt-3.5 border-t border-cg-shellstone pt-3">
                    <p className="flex items-center gap-1.5 text-[11px] font-medium text-cg-ink">
                      <Clock className="h-3.5 w-3.5 text-cg-royale" />
                      Créneau horaire{" "}
                      <span className="text-cg-muted">(optionnel)</span>
                    </p>
                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                      {timeSlots.map((slot) => {
                        const isActive = selectedSlot === slot;
                        return (
                          <button
                            key={slot}
                            type="button"
                            onClick={() =>
                              setSelectedSlot((prev) =>
                                prev === slot ? null : slot
                              )
                            }
                            className={`h-8 border px-2 text-[11px] font-medium tabular-nums transition-colors ${
                              isActive
                                ? "border-cg-royale bg-cg-royale text-cg-white"
                                : "border-cg-shellstone bg-cg-white text-cg-ink hover:border-cg-royale"
                            }`}
                          >
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-cg-shellstone pt-3 text-xs text-cg-muted">
              <a
                href={`mailto:${studio.email}`}
                className="inline-flex items-center gap-1.5 hover:text-cg-royale"
              >
                <Mail className="h-3.5 w-3.5 text-cg-royale" />
                {studio.email}
              </a>
              <a
                href={`tel:${studio.phone.replace(/[^\d+]/g, "")}`}
                className="inline-flex items-center gap-1.5 font-medium text-cg-ink tabular-nums hover:text-cg-royale"
              >
                <Phone className="h-3.5 w-3.5 text-cg-royale" />
                {studio.phone}
              </a>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-cg-royale" />
                Normandie &amp; France
              </span>
            </div>
          </div>

          {/* Colonne droite : Formulaire concis tenant sans scroll */}
          <div className="lg:col-span-7">
            <div className="border border-cg-shellstone bg-cg-swan/40 p-5 sm:p-6">
              {ticketId ? (
                <div className="py-8 text-center">
                  <CheckCircle2 className="mx-auto h-9 w-9 text-cg-royale" />
                  <p className="mt-3 text-[11px] font-semibold tracking-[0.2em] text-cg-royale uppercase tabular-nums">
                    Demande enregistrée — {ticketId}
                  </p>
                  <h2 className="mt-1.5 text-xl font-semibold text-cg-black">
                    Merci {fullName}
                  </h2>
                  <p className="mx-auto mt-2 max-w-md text-sm text-cg-muted">
                    Votre message ({selectedSubject}) a bien été transmis au
                    studio. Réponse sous 24h ouvrées.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setTicketId(null);
                      setMessage("");
                    }}
                    className="mt-6 inline-flex h-10 items-center bg-cg-royale px-5 text-xs font-semibold tracking-[0.14em] text-cg-white uppercase hover:bg-cg-sapphire"
                  >
                    Envoyer une autre demande
                  </button>
                </div>
              ) : (
                <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
                  {turnstileSiteKey && (
                    <Script
                      src="https://challenges.cloudflare.com/turnstile/v0/api.js"
                      strategy="afterInteractive"
                    />
                  )}
                  <div className="hidden" aria-hidden="true">
                    <label htmlFor="company_tax_id">Ne pas remplir</label>
                    <input
                      id="company_tax_id"
                      name="company_tax_id"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                    />
                  </div>

                  {/* Dropdown Objet custom aux couleurs CG Audiovisuel */}
                  <div ref={subjectRef} className="relative">
                    <label className="block text-[11px] font-semibold tracking-[0.14em] text-cg-royale uppercase">
                      Objet de votre demande *
                    </label>
                    <button
                      type="button"
                      onClick={() => setSubjectOpen((p) => !p)}
                      aria-expanded={subjectOpen}
                      className="mt-1.5 flex h-10 w-full items-center justify-between border border-cg-shellstone bg-cg-white px-3.5 text-left text-sm font-medium text-cg-black transition-colors hover:border-cg-royale focus:border-cg-royale focus:outline-none"
                    >
                      <span className="truncate">{selectedSubject}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-cg-royale transition-transform duration-200 ${
                          subjectOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {subjectOpen && (
                      <div className="absolute right-0 left-0 z-30 mt-1 max-h-72 overflow-y-auto border border-cg-royale bg-cg-white shadow-lg">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSubject(DEFAULT_CONTACT_SUBJECT);
                            setSubjectOpen(false);
                          }}
                          className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                            selectedSubject === DEFAULT_CONTACT_SUBJECT
                              ? "bg-cg-royale text-cg-white"
                              : "text-cg-black hover:bg-cg-swan"
                          }`}
                        >
                          <span>{DEFAULT_CONTACT_SUBJECT}</span>
                          {selectedSubject === DEFAULT_CONTACT_SUBJECT && (
                            <Check className="h-3.5 w-3.5 text-cg-quicksand" />
                          )}
                        </button>

                        {PRESTATION_CATEGORIES.map((cat) => (
                          <div key={cat.id} className="border-t border-cg-shellstone">
                            <p className="bg-cg-swan px-3.5 py-1.5 text-[10px] font-semibold tracking-[0.16em] text-cg-royale uppercase">
                              {cat.label}
                            </p>
                            {cat.items.map((item) => {
                              const active = selectedSubject === item.subject;
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedSubject(item.subject);
                                    setSubjectOpen(false);
                                  }}
                                  className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-xs transition-colors ${
                                    active
                                      ? "bg-cg-royale font-semibold text-cg-white"
                                      : "text-cg-ink hover:bg-cg-swan/70 hover:text-cg-royale"
                                  }`}
                                >
                                  <span>{item.subject}</span>
                                  {active && (
                                    <Check className="h-3.5 w-3.5 text-cg-quicksand" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-cg-muted">
                      <span className="tabular-nums">
                        Date : {formattedDateLabel}
                        {rangeStart &&
                          (!isMultiDay || !rangeEnd) &&
                          selectedSlot &&
                          ` • ${selectedSlot}`}
                      </span>
                      <Link
                        href="/prestations"
                        className="inline-flex items-center gap-1 font-semibold text-cg-royale hover:text-cg-sapphire"
                      >
                        Détail des prestations
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>

                  {errorText && (
                    <div className="border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                      {errorText}
                    </div>
                  )}

                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="client_name"
                        className="block text-[11px] font-semibold tracking-[0.14em] text-cg-ink uppercase"
                      >
                        Nom &amp; Prénom *
                      </label>
                      <input
                        id="client_name"
                        required
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Camille Laurent"
                        className="mt-1 h-10 w-full border border-cg-shellstone bg-cg-white px-3.5 text-sm text-cg-ink focus:border-cg-royale focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="client_email"
                        className="block text-[11px] font-semibold tracking-[0.14em] text-cg-ink uppercase"
                      >
                        Adresse e-mail *
                      </label>
                      <input
                        id="client_email"
                        required
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="camille@ecurie.fr"
                        className="mt-1 h-10 w-full border border-cg-shellstone bg-cg-white px-3.5 text-sm text-cg-ink focus:border-cg-royale focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="client_phone"
                        className="block text-[11px] font-semibold tracking-[0.14em] text-cg-muted uppercase"
                      >
                        Téléphone{" "}
                        <span className="font-normal lowercase">
                          (optionnel)
                        </span>
                      </label>
                      <input
                        id="client_phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+33 6 00 00 00 00"
                        className="mt-1 h-10 w-full border border-cg-shellstone bg-cg-white px-3.5 text-sm text-cg-ink focus:border-cg-royale focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="location"
                        className="block text-[11px] font-semibold tracking-[0.14em] text-cg-muted uppercase"
                      >
                        Lieu / Événement{" "}
                        <span className="font-normal lowercase">
                          (optionnel)
                        </span>
                      </label>
                      <input
                        id="location"
                        type="text"
                        value={locationInput}
                        onChange={(e) => setLocationInput(e.target.value)}
                        placeholder="Deauville, Saumur, Normandie…"
                        className="mt-1 h-10 w-full border border-cg-shellstone bg-cg-white px-3.5 text-sm text-cg-ink focus:border-cg-royale focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="message"
                      className="block text-[11px] font-semibold tracking-[0.14em] text-cg-muted uppercase"
                    >
                      Détails de votre projet{" "}
                      <span className="font-normal lowercase">
                        (optionnel)
                      </span>
                    </label>
                    <textarea
                      id="message"
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Précisez vos besoins (photo, vidéo, nombre de journées, lieu…)"
                      className="mt-1 w-full border border-cg-shellstone bg-cg-white p-3 text-sm text-cg-ink focus:border-cg-royale focus:outline-none"
                    />
                  </div>

                  <div className="space-y-2.5 pt-1">
                    {turnstileSiteKey && (
                      <div
                        className="cf-turnstile"
                        data-sitekey={turnstileSiteKey}
                        data-theme="light"
                      />
                    )}
                    <p className="text-[11px] text-cg-muted">
                      <span className="font-semibold text-cg-royale">*</span>{" "}
                      Champs obligatoires — le téléphone, le lieu, les dates et
                      le message sont optionnels.
                    </p>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 bg-cg-royale px-8 text-xs font-semibold tracking-[0.16em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire disabled:opacity-60"
                    >
                      {isSubmitting && (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      )}
                      {isSubmitting
                        ? "Envoi en cours…"
                        : "Envoyer la demande"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
