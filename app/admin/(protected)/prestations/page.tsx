"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  ArrowRight,
  Calculator,
  Camera,
  Car,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Film,
  Fuel,
  Loader2,
  MapPin,
  Minus,
  Navigation,
  Plus,
  Receipt,
  RotateCcw,
  Send,
  Settings,
  Sparkles,
  Video,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { calculateDrivingDistance } from "@/app/actions/distance";
import {
  getDailyFranceFuelPrices,
  type DailyFuelPrices,
} from "@/app/actions/fuelPrices";

interface ServiceRate {
  id: "video_tournage" | "montage_video" | "photographie" | "retouches_photo";
  title: string;
  shortDesc: string;
  icon: LucideIcon;
  hourlyRate: number;
  halfHourRate: number;
  halfDayRate: number;
  fullDayRate: number;
}

interface ServiceQuantities {
  fullDays: number;
  halfDays: number;
  extraHours: number;
  halfHours: number;
}

type ServiceId = ServiceRate["id"];
type QuantityField = keyof ServiceQuantities;
type TripType = "one_way" | "round_trip";
type FuelType = "essence" | "diesel" | "electrique";

const ORIGIN_STORAGE_KEY = "cg_origin_address";
const VEHICLE_SETTINGS_STORAGE_KEY = "cg_vehicle_settings_v1";
const PRESTATIONS_TO_COMPTA_DRAFT_KEY = "cg_prestations_to_comptabilite_draft";

const SERVICE_TO_COMPTA_CATEGORY: Record<ServiceId, string> = {
  video_tournage: "Vidéo / Film",
  montage_video: "Vidéo / Film",
  photographie: "Concours Équestre",
  retouches_photo: "Concours Équestre",
};

interface VehicleSettings {
  vehicleName: string;
  fuelType: FuelType;
  consumptionPer100: number;
  wearPerKm: number;
  manualFuelPrice: number | null;
}

const DEFAULT_VEHICLE_SETTINGS: VehicleSettings = {
  vehicleName: "",
  fuelType: "essence",
  consumptionPer100: 6.0,
  wearPerKm: 0.1,
  manualFuelPrice: null,
};

const DEFAULT_FUEL_PRICES: DailyFuelPrices = {
  essencePerLiter: 1.78,
  dieselPerLiter: 1.69,
  electricPerKwh: 0.25,
  source: "fallback",
  updatedDate: "",
};

function getEffectiveFuelUnitPrice(
  settings: VehicleSettings,
  prices: DailyFuelPrices
): number {
  if (settings.manualFuelPrice !== null && settings.manualFuelPrice >= 0) {
    return settings.manualFuelPrice;
  }
  if (settings.fuelType === "essence") return prices.essencePerLiter;
  if (settings.fuelType === "diesel") return prices.dieselPerLiter;
  return prices.electricPerKwh;
}

function computePerKmRate(
  settings: VehicleSettings,
  prices: DailyFuelPrices
): number {
  const unitPrice = getEffectiveFuelUnitPrice(settings, prices);
  const fuelPerKm = (settings.consumptionPer100 / 100) * unitPrice;
  return Math.round((fuelPerKm + settings.wearPerKm) * 1000) / 1000;
}

const SERVICE_RATES: ServiceRate[] = [
  {
    id: "video_tournage",
    title: "Vidéo – Tournage / Prise de vue",
    shortDesc: "Captation sur site, cadrage & son",
    icon: Video,
    hourlyRate: 60,
    halfHourRate: 35,
    halfDayRate: 190,
    fullDayRate: 320,
  },
  {
    id: "montage_video",
    title: "Montage vidéo",
    shortDesc: "Dérushage, montage & étalonnage",
    icon: Film,
    hourlyRate: 50,
    halfHourRate: 30,
    halfDayRate: 170,
    fullDayRate: 300,
  },
  {
    id: "photographie",
    title: "Photographie",
    shortDesc: "Shooting événementiel, équin ou portrait",
    icon: Camera,
    hourlyRate: 40,
    halfHourRate: 25,
    halfDayRate: 120,
    fullDayRate: 210,
  },
  {
    id: "retouches_photo",
    title: "Retouches photographiques",
    shortDesc: "Tri, colorimétrie & retouches",
    icon: Sparkles,
    hourlyRate: 30,
    halfHourRate: 20,
    halfDayRate: 80,
    fullDayRate: 140,
  },
];

const INITIAL_QUANTITIES: Record<ServiceId, ServiceQuantities> = {
  video_tournage: { fullDays: 0, halfDays: 0, extraHours: 0, halfHours: 0 },
  montage_video: { fullDays: 0, halfDays: 0, extraHours: 0, halfHours: 0 },
  photographie: { fullDays: 0, halfDays: 0, extraHours: 0, halfHours: 0 },
  retouches_photo: { fullDays: 0, halfDays: 0, extraHours: 0, halfHours: 0 },
};

function formatEuro(amount: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

function clampNonNegativeInt(raw: string): number {
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed) || parsed < 0) return 0;
  return Math.min(parsed, 999);
}

function clampNonNegativeFloat(raw: string, max = 9999): number {
  const normalized = raw.replace(",", ".");
  const parsed = Number.parseFloat(normalized);
  if (Number.isNaN(parsed) || parsed < 0) return 0;
  return Math.min(Math.round(parsed * 1000) / 1000, max);
}

interface DecimalInputProps {
  value: number;
  max?: number;
  integerOnly?: boolean;
  onChangeValue: (next: number) => void;
  className?: string;
  ariaLabel?: string;
}

function DecimalInput({
  value,
  max = 9999,
  integerOnly = false,
  onChangeValue,
  className = "",
  ariaLabel,
}: DecimalInputProps) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState("");

  const displayValue = focused ? draft : String(value).replace(".", ",");

  return (
    <input
      type="text"
      inputMode={integerOnly ? "numeric" : "decimal"}
      aria-label={ariaLabel}
      value={displayValue}
      onFocus={(e) => {
        setFocused(true);
        setDraft(value === 0 ? "" : String(value).replace(".", ","));
        requestAnimationFrame(() => e.target.select());
      }}
      onChange={(e) => {
        const cleaned = integerOnly
          ? e.target.value.replace(/\D/g, "")
          : e.target.value.replace(/[^0-9.,]/g, "");
        setDraft(cleaned);
        if (cleaned === "") {
          onChangeValue(0);
          return;
        }
        const parsed = integerOnly
          ? Number.parseInt(cleaned, 10)
          : Number.parseFloat(cleaned.replace(",", "."));
        if (!Number.isNaN(parsed) && parsed >= 0) {
          onChangeValue(Math.min(parsed, max));
        }
      }}
      onBlur={() => {
        setFocused(false);
        if (draft.trim() === "") {
          onChangeValue(0);
        } else {
          onChangeValue(
            integerOnly
              ? Math.min(clampNonNegativeInt(draft), max)
              : clampNonNegativeFloat(draft, max)
          );
        }
      }}
      className={className}
    />
  );
}

interface QuantityStepperProps {
  label: string;
  rateLabel: string;
  value: number;
  onChange: (nextValue: number) => void;
}

function QuantityStepper({
  label,
  rateLabel,
  value,
  onChange,
}: QuantityStepperProps) {
  const isActive = value > 0;

  return (
    <div className="space-y-0.5">
      <div className="flex items-center justify-between px-0.5 text-[10px] lg:hidden">
        <span className="font-semibold tracking-wider text-cg-muted uppercase">
          {label}
        </span>
        <span className="font-mono text-cg-muted/80">{rateLabel}</span>
      </div>
      <div
        className={`flex items-center justify-between border px-1 py-0.5 transition-colors ${
          isActive
            ? "border-cg-royale bg-cg-royale/10"
            : "border-cg-shellstone bg-cg-swan/40 hover:border-cg-sapphire"
        }`}
      >
        <button
          type="button"
          onClick={() => onChange(Math.max(0, value - 1))}
          disabled={value <= 0}
          aria-label={`Diminuer ${label}`}
          className="flex h-7 w-7 cursor-pointer items-center justify-center text-cg-muted transition-colors hover:bg-cg-white hover:text-cg-black disabled:pointer-events-none disabled:opacity-30"
        >
          <Minus className="h-3 w-3" />
        </button>

        <DecimalInput
          value={value}
          max={999}
          integerOnly
          ariaLabel={label}
          onChangeValue={onChange}
          className="w-10 bg-transparent text-center font-mono text-xs font-semibold text-cg-black focus:outline-none sm:text-sm"
        />

        <button
          type="button"
          onClick={() => onChange(Math.min(999, value + 1))}
          aria-label={`Augmenter ${label}`}
          className="flex h-7 w-7 cursor-pointer items-center justify-center text-cg-muted transition-colors hover:bg-cg-white hover:text-cg-black"
        >
          <Plus className="h-3 w-3" />
        </button>
      </div>
      <p className="hidden text-center font-mono text-[10px] text-cg-muted lg:block">
        {rateLabel}
      </p>
    </div>
  );
}

export default function AdminPrestationsCalculatorPage() {
  const router = useRouter();
  const [quantities, setQuantities] =
    useState<Record<ServiceId, ServiceQuantities>>(INITIAL_QUANTITIES);

  // Frais de déplacement
  const [originAddress, setOriginAddress] = useState("Saumur");
  const [destinationAddress, setDestinationAddress] = useState("");
  const [distanceKm, setDistanceKm] = useState(0);
  const [durationMinutes, setDurationMinutes] = useState<number | null>(null);
  const [routeCoords, setRouteCoords] = useState<{
    origin: { lat: number; lon: number };
    dest: { lat: number; lon: number };
  } | null>(null);
  const [tripType, setTripType] = useState<TripType>("round_trip");
  const [tollsEuros, setTollsEuros] = useState(0);
  const [vehicleSettings, setVehicleSettings] = useState<VehicleSettings>(
    DEFAULT_VEHICLE_SETTINGS
  );
  const [fuelPrices, setFuelPrices] =
    useState<DailyFuelPrices>(DEFAULT_FUEL_PRICES);
  const [ratePerKm, setRatePerKm] = useState<number>(() =>
    computePerKmRate(DEFAULT_VEHICLE_SETTINGS, DEFAULT_FUEL_PRICES)
  );
  const [discountType, setDiscountType] = useState<"percent" | "fixed">(
    "percent"
  );
  const [discountValue, setDiscountValue] = useState(0);
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [isCalculatingDistance, setIsCalculatingDistance] = useState(false);

  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 4500);
    return () => clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    if (!showVehicleModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowVehicleModal(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showVehicleModal]);

  useEffect(() => {
    let active = true;

    void (async () => {
      const savedOrigin = window.localStorage.getItem(ORIGIN_STORAGE_KEY);
      if (savedOrigin) setOriginAddress(savedOrigin);

      let initialSettings = DEFAULT_VEHICLE_SETTINGS;
      try {
        const raw = window.localStorage.getItem(VEHICLE_SETTINGS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<VehicleSettings>;
          initialSettings = {
            vehicleName:
              typeof parsed.vehicleName === "string" ? parsed.vehicleName : "",
            fuelType:
              parsed.fuelType === "essence" ||
              parsed.fuelType === "diesel" ||
              parsed.fuelType === "electrique"
                ? parsed.fuelType
                : "essence",
            consumptionPer100:
              typeof parsed.consumptionPer100 === "number" &&
              parsed.consumptionPer100 >= 0
                ? parsed.consumptionPer100
                : 6.0,
            wearPerKm:
              typeof parsed.wearPerKm === "number" && parsed.wearPerKm >= 0
                ? parsed.wearPerKm
                : 0.1,
            manualFuelPrice:
              typeof parsed.manualFuelPrice === "number" &&
              parsed.manualFuelPrice >= 0
                ? parsed.manualFuelPrice
                : null,
          };
          setVehicleSettings(initialSettings);
        }
      } catch {
        // Ignore corrupted localStorage
      }

      const token = supabase
        ? (await supabase.auth.getSession()).data.session?.access_token
        : null;
      if (!active) return;

      const prices = await getDailyFranceFuelPrices(token);
      if (!active) return;

      setFuelPrices(prices);
      setRatePerKm(computePerKmRate(initialSettings, prices));
    })();

    return () => {
      active = false;
    };
  }, []);

  const handleOriginChange = (val: string) => {
    setOriginAddress(val);
    window.localStorage.setItem(ORIGIN_STORAGE_KEY, val);
  };

  const updateVehicleSettings = (patch: Partial<VehicleSettings>) => {
    setVehicleSettings((prev) => {
      const next: VehicleSettings = { ...prev, ...patch };
      window.localStorage.setItem(
        VEHICLE_SETTINGS_STORAGE_KEY,
        JSON.stringify(next)
      );
      setRatePerKm(computePerKmRate(next, fuelPrices));
      return next;
    });
  };

  const updateQuantity = (
    serviceId: ServiceId,
    field: QuantityField,
    value: number
  ) => {
    setQuantities((prev) => ({
      ...prev,
      [serviceId]: {
        ...prev[serviceId],
        [field]: value,
      },
    }));
  };

  const handleCalculateDistance = async () => {
    if (!originAddress.trim() || !destinationAddress.trim()) {
      setFeedback({
        text: "Renseignez l’adresse de départ et l’adresse de destination.",
        type: "error",
      });
      return;
    }

    setIsCalculatingDistance(true);
    const token = supabase
      ? (await supabase.auth.getSession()).data.session?.access_token
      : null;

    const res = await calculateDrivingDistance(
      originAddress,
      destinationAddress,
      token
    );

    setIsCalculatingDistance(false);

    if (res.success && typeof res.distanceKm === "number") {
      setDistanceKm(res.distanceKm);
      setDurationMinutes(res.durationMinutes ?? null);
      if (res.originCoords && res.destinationCoords) {
        setRouteCoords({
          origin: res.originCoords,
          dest: res.destinationCoords,
        });
      }
      setFeedback({
        text: `Itinéraire calculé : ${res.distanceKm} km (aller simple).`,
        type: "success",
      });
    } else {
      setFeedback({
        text:
          res.error || "Impossible de calculer la distance automatiquement.",
        type: "error",
      });
    }
  };

  const resetAll = () => {
    setQuantities(INITIAL_QUANTITIES);
    setDestinationAddress("");
    setDistanceKm(0);
    setDurationMinutes(null);
    setRouteCoords(null);
    setTollsEuros(0);
    setDiscountValue(0);
    setCopied(false);
    setFeedback({
      text: "Tous les compteurs ont été remis à zéro.",
      type: "success",
    });
  };

  const breakdown = useMemo(() => {
    return SERVICE_RATES.map((service) => {
      const q = quantities[service.id];
      const fullDayTotal = q.fullDays * service.fullDayRate;
      const halfDayTotal = q.halfDays * service.halfDayRate;
      const hourlyTotal = q.extraHours * service.hourlyRate;
      const halfHourTotal = q.halfHours * service.halfHourRate;
      const subtotal =
        fullDayTotal + halfDayTotal + hourlyTotal + halfHourTotal;
      const estimatedHours =
        q.fullDays * 8 + q.halfDays * 4 + q.extraHours + q.halfHours * 0.5;

      return {
        service,
        quantities: q,
        fullDayTotal,
        halfDayTotal,
        hourlyTotal,
        halfHourTotal,
        subtotal,
        estimatedHours,
      };
    });
  }, [quantities]);

  const selectedItems = useMemo(
    () => breakdown.filter((item) => item.subtotal > 0),
    [breakdown]
  );

  const servicesTotal = useMemo(
    () => breakdown.reduce((sum, item) => sum + item.subtotal, 0),
    [breakdown]
  );

  const totalEstimatedHours = useMemo(
    () => breakdown.reduce((sum, item) => sum + item.estimatedHours, 0),
    [breakdown]
  );

  const effectiveTravelKm = useMemo(() => {
    const raw = tripType === "round_trip" ? distanceKm * 2 : distanceKm;
    return Math.round(raw * 10) / 10;
  }, [distanceKm, tripType]);

  const travelDistanceCost = useMemo(() => {
    return Math.round(effectiveTravelKm * ratePerKm * 100) / 100;
  }, [effectiveTravelKm, ratePerKm]);

  const travelCost = useMemo(() => {
    return Math.round((travelDistanceCost + tollsEuros) * 100) / 100;
  }, [travelDistanceCost, tollsEuros]);

  const rawTotal = useMemo(
    () => Math.round((servicesTotal + travelCost) * 100) / 100,
    [servicesTotal, travelCost]
  );

  const discountAmount = useMemo(() => {
    if (discountValue <= 0 || rawTotal <= 0) return 0;
    if (discountType === "percent") {
      const pct = Math.min(discountValue, 100);
      return Math.round(rawTotal * (pct / 100) * 100) / 100;
    }
    return Math.min(rawTotal, Math.round(discountValue * 100) / 100);
  }, [discountType, discountValue, rawTotal]);

  const grandTotal = useMemo(
    () => Math.max(0, Math.round((rawTotal - discountAmount) * 100) / 100),
    [rawTotal, discountAmount]
  );

  const handleSendToComptabilite = () => {
    if (selectedItems.length === 0 && travelCost <= 0) {
      setFeedback({
        text: "Renseignez au moins une prestation ou un déplacement avant d’envoyer en comptabilité.",
        type: "error",
      });
      return;
    }

    const categoriesSet = new Set<string>();
    const noteParts: string[] = [];

    for (const item of selectedItems) {
      categoriesSet.add(SERVICE_TO_COMPTA_CATEGORY[item.service.id]);
      const details: string[] = [];
      if (item.quantities.fullDays > 0)
        details.push(`${item.quantities.fullDays} j.`);
      if (item.quantities.halfDays > 0)
        details.push(`${item.quantities.halfDays} ½ j.`);
      if (item.quantities.extraHours > 0)
        details.push(`${item.quantities.extraHours} h`);
      if (item.quantities.halfHours > 0)
        details.push(`${item.quantities.halfHours} ½ h`);
      noteParts.push(
        `${item.service.title} (${details.join(" + ")} = ${formatEuro(item.subtotal)})`
      );
    }

    if (travelCost > 0) {
      const tripLabel = tripType === "round_trip" ? "A/R" : "Aller";
      const from = originAddress.trim() || "Départ local";
      const to = destinationAddress.trim() || "Destination";
      const tollsNote =
        tollsEuros > 0 ? ` + ${formatEuro(tollsEuros)} péages` : "";
      noteParts.push(
        `Déplacement de ${from} à ${to} (${tripLabel} · ${effectiveTravelKm} km${tollsNote} = ${formatEuro(travelCost)})`
      );
    }

    if (discountAmount > 0) {
      const discLabel =
        discountType === "percent"
          ? `-${discountValue}%`
          : `-${formatEuro(discountAmount)}`;
      noteParts.push(
        `Remise commerciale : ${discLabel} (-${formatEuro(discountAmount)})`
      );
    }

    const draft = {
      budgetEuros: grandTotal,
      categories: Array.from(categoriesSet),
      notes: noteParts.join(" | "),
    };

    window.sessionStorage.setItem(
      PRESTATIONS_TO_COMPTA_DRAFT_KEY,
      JSON.stringify(draft)
    );
    router.push("/admin/activite");
  };

  const wazeUrl = routeCoords
    ? `https://www.waze.com/fr/live-map/directions?from=ll.${routeCoords.origin.lat}%2C${routeCoords.origin.lon}&to=ll.${routeCoords.dest.lat}%2C${routeCoords.dest.lon}&navigate=yes`
    : "https://www.waze.com/fr/live-map";

  const googleMapsUrl =
    originAddress.trim() && destinationAddress.trim()
      ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
          originAddress.trim()
        )}&destination=${encodeURIComponent(destinationAddress.trim())}`
      : destinationAddress.trim()
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            destinationAddress.trim()
          )}`
        : "https://www.google.com/maps";

  const handleCopySummary = async () => {
    if (selectedItems.length === 0 && travelCost <= 0) {
      setFeedback({
        text: "Renseignez au moins une prestation ou un déplacement avant de copier.",
        type: "error",
      });
      return;
    }

    const lines: string[] = [
      "RÉCAPITULATIF PRESTATIONS — CG AUDIOVISUEL",
      "",
    ];

    for (const item of selectedItems) {
      const parts: string[] = [];
      if (item.quantities.fullDays > 0) {
        parts.push(
          `${item.quantities.fullDays} journée${item.quantities.fullDays > 1 ? "s" : ""} complète${item.quantities.fullDays > 1 ? "s" : ""} (${formatEuro(item.fullDayTotal)})`
        );
      }
      if (item.quantities.halfDays > 0) {
        parts.push(
          `${item.quantities.halfDays} demi-journée${item.quantities.halfDays > 1 ? "s" : ""} (${formatEuro(item.halfDayTotal)})`
        );
      }
      if (item.quantities.extraHours > 0) {
        parts.push(
          `${item.quantities.extraHours} h supp. (${formatEuro(item.hourlyTotal)})`
        );
      }
      if (item.quantities.halfHours > 0) {
        parts.push(
          `${item.quantities.halfHours} demi-heure${item.quantities.halfHours > 1 ? "s" : ""} (${formatEuro(item.halfHourTotal)})`
        );
      }

      lines.push(`• ${item.service.title} : ${formatEuro(item.subtotal)}`);
      lines.push(`  Détail : ${parts.join(" + ")}`);
    }

    if (travelCost > 0) {
      const tripLabel =
        tripType === "round_trip" ? "Aller-retour" : "Aller simple";
      const routeInfo = destinationAddress.trim()
        ? ` (${originAddress.trim()} → ${destinationAddress.trim()})`
        : "";
      lines.push(
        `• Frais de déplacement${routeInfo} : ${formatEuro(travelCost)}`
      );
      lines.push(
        `  Détail : ${tripLabel} · ${effectiveTravelKm} km × ${formatEuro(ratePerKm)}/km${
          tollsEuros > 0 ? ` + ${formatEuro(tollsEuros)} péages` : ""
        }`
      );
    }

    if (discountAmount > 0) {
      lines.push("");
      lines.push(`Sous-total brut : ${formatEuro(rawTotal)}`);
      lines.push(
        `Remise commerciale (${
          discountType === "percent"
            ? `${discountValue}%`
            : formatEuro(discountAmount)
        }) : -${formatEuro(discountAmount)}`
      );
    }

    lines.push("");
    lines.push(`TOTAL GÉNÉRAL : ${formatEuro(grandTotal)}`);

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setFeedback({
        text: "Récapitulatif copié dans le presse-papiers.",
        type: "success",
      });
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setFeedback({
        text: "Impossible d’accéder au presse-papiers.",
        type: "error",
      });
    }
  };

  return (
    <div className="flex w-full flex-col gap-3.5 lg:-m-10 lg:h-screen lg:w-auto lg:overflow-hidden lg:p-6">
      {/* En-tête compact pleine largeur */}
      <header className="flex shrink-0 flex-col justify-between gap-2.5 border-b border-cg-shellstone pb-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.2em] text-cg-sapphire uppercase">
            Outil Interne · Grille Tarifaire
          </p>
          <h1 className="mt-0.5 flex items-center gap-2 text-2xl font-semibold text-cg-black">
            <Calculator className="h-5 w-5 text-cg-royale" />
            Prestations
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={resetAll}
            disabled={grandTotal === 0 && !destinationAddress}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-cg-shellstone bg-cg-white px-3 text-[11px] font-semibold tracking-[0.1em] text-cg-ink uppercase transition-colors hover:border-cg-royale hover:bg-cg-royale hover:text-cg-white disabled:pointer-events-none disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Réinitialiser
          </button>

          <button
            type="button"
            onClick={() => void handleCopySummary()}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 bg-cg-royale px-4 text-[11px] font-semibold tracking-[0.12em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copied ? "Copié !" : "Copier le récapitulatif"}
          </button>
        </div>
      </header>

      {feedback && (
        <div
          className={`flex shrink-0 items-center justify-between border px-4 py-1.5 text-xs font-medium ${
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

      {/* Grille principale : Calculateur à gauche + Total Général à droite (zéro scroll desktop) */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="flex min-h-0 flex-col justify-between gap-3.5 xl:col-span-8">
          {/* TABLEAU DES 4 PRESTATIONS */}
          <section className="overflow-hidden border border-cg-shellstone bg-cg-white">
            <div className="hidden grid-cols-12 gap-3 border-b border-cg-shellstone bg-cg-swan px-4 py-2 text-[10px] font-semibold tracking-[0.16em] text-cg-royale uppercase lg:grid">
              <div className="col-span-4">Prestation &amp; Tarifs</div>
              <div className="col-span-7 grid grid-cols-4 gap-2 text-center">
                <span>Journées (8 h)</span>
                <span>Demi-j. (4 h)</span>
                <span>Heures (1 h)</span>
                <span>Demi-h. (30m)</span>
              </div>
              <div className="col-span-1 text-right">Total</div>
            </div>

            <div className="divide-y divide-cg-shellstone">
              {breakdown.map(({ service, quantities: q, subtotal }) => {
                const Icon = service.icon;
                const hasAmount = subtotal > 0;

                return (
                  <div
                    key={service.id}
                    className={`grid grid-cols-1 gap-2.5 p-2.5 transition-colors lg:grid-cols-12 lg:items-center lg:px-3.5 lg:py-2.5 ${
                      hasAmount ? "bg-cg-royale/[0.04]" : "hover:bg-cg-swan/40"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3 lg:col-span-4">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-cg-shellstone bg-cg-swan text-cg-royale">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <h2
                          className="truncate text-sm font-semibold text-cg-black"
                          title={service.title}
                        >
                          {service.title}
                        </h2>
                        <p className="truncate text-[11px] text-cg-muted">
                          {service.shortDesc}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:col-span-7">
                      <QuantityStepper
                        label="Journées (8 h)"
                        rateLabel={`${formatEuro(service.fullDayRate)} / j.`}
                        value={q.fullDays}
                        onChange={(val) =>
                          updateQuantity(service.id, "fullDays", val)
                        }
                      />

                      <QuantityStepper
                        label="Demi-journées (4 h)"
                        rateLabel={`${formatEuro(service.halfDayRate)} / ½ j.`}
                        value={q.halfDays}
                        onChange={(val) =>
                          updateQuantity(service.id, "halfDays", val)
                        }
                      />

                      <QuantityStepper
                        label="Heures (1 h)"
                        rateLabel={`${formatEuro(service.hourlyRate)} / h`}
                        value={q.extraHours}
                        onChange={(val) =>
                          updateQuantity(service.id, "extraHours", val)
                        }
                      />

                      <QuantityStepper
                        label="Demi-heures (30m)"
                        rateLabel={`${formatEuro(service.halfHourRate)} / ½ h`}
                        value={q.halfHours}
                        onChange={(val) =>
                          updateQuantity(service.id, "halfHours", val)
                        }
                      />
                    </div>

                    <div className="flex items-center justify-between border-t border-cg-shellstone/60 pt-2 lg:col-span-1 lg:justify-end lg:border-t-0 lg:pt-0">
                      <span className="text-[10px] font-semibold tracking-widest text-cg-muted uppercase lg:hidden">
                        Sous-total
                      </span>
                      <span
                        className={`text-base font-semibold tabular-nums sm:text-lg ${
                          hasAmount ? "text-cg-royale" : "text-cg-muted/50"
                        }`}
                      >
                        {formatEuro(subtotal)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* CALCULATEUR DE FRAIS DE DÉPLACEMENT */}
          <section className="space-y-2.5 border border-cg-shellstone bg-cg-white p-3.5 sm:px-4 sm:py-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-cg-shellstone bg-cg-swan text-cg-royale">
                  <Car className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-xs font-semibold tracking-[0.16em] text-cg-black uppercase">
                    Frais de déplacement
                  </h2>
                  <p className="text-[11px] text-cg-muted">
                    Conso réglée :{" "}
                    <span className="font-semibold text-cg-ink">
                      {vehicleSettings.consumptionPer100}{" "}
                      {vehicleSettings.fuelType === "electrique" ? "kWh" : "L"}
                      /100 km
                    </span>{" "}
                    ·{" "}
                    <span className="font-semibold text-cg-royale">
                      {vehicleSettings.fuelType === "essence"
                        ? "Essence"
                        : vehicleSettings.fuelType === "diesel"
                          ? "Diesel"
                          : "Électrique"}
                    </span>{" "}
                    (
                    {getEffectiveFuelUnitPrice(vehicleSettings, fuelPrices)
                      .toFixed(2)
                      .replace(".", ",")}{" "}
                    {vehicleSettings.fuelType === "electrique"
                      ? "€/kWh"
                      : "€/L"}
                    {vehicleSettings.manualFuelPrice !== null
                      ? " manuel"
                      : fuelPrices.source === "gouv"
                        ? " moy. FR"
                        : " réf."}
                    )
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowVehicleModal(true)}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 border border-cg-shellstone bg-cg-swan/40 px-2.5 text-[11px] font-semibold text-cg-ink transition-colors hover:border-cg-royale hover:bg-cg-royale hover:text-cg-white"
                >
                  <Settings className="h-3.5 w-3.5" />
                  Carburant &amp; Conso
                </button>

                <a
                  href={wazeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1 border border-cg-shellstone bg-cg-white px-2.5 text-[11px] font-semibold text-cg-sapphire transition-colors hover:border-cg-royale hover:text-cg-royale"
                >
                  <ExternalLink className="h-3 w-3" />
                  Waze
                </a>

                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1 border border-cg-shellstone bg-cg-white px-2.5 text-[11px] font-semibold text-emerald-800 transition-colors hover:border-emerald-700"
                >
                  <ExternalLink className="h-3 w-3" />
                  Maps
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 items-end gap-2.5 md:grid-cols-12">
              <div className="space-y-1 md:col-span-4">
                <label className="flex items-center gap-1 text-[10px] font-semibold tracking-[0.14em] text-cg-muted uppercase">
                  <MapPin className="h-3 w-3 text-cg-royale" />
                  Adresse locale (départ)
                </label>
                <input
                  type="text"
                  value={originAddress}
                  onChange={(e) => handleOriginChange(e.target.value)}
                  placeholder="Ex : Saumur"
                  className="h-9 w-full border border-cg-shellstone bg-cg-swan/40 px-3 text-xs text-cg-ink focus:border-cg-royale focus:bg-cg-white focus:outline-none"
                />
              </div>

              <div className="space-y-1 md:col-span-5">
                <label className="flex items-center gap-1 text-[10px] font-semibold tracking-[0.14em] text-cg-muted uppercase">
                  <Navigation className="h-3 w-3 text-cg-royale" />
                  Lieu de la prestation (destination)
                </label>
                <input
                  type="text"
                  value={destinationAddress}
                  onChange={(e) => setDestinationAddress(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void handleCalculateDistance();
                    }
                  }}
                  placeholder="Ex : Lamotte-Beuvron, Parc Équestre"
                  className="h-9 w-full border border-cg-shellstone bg-cg-swan/40 px-3 text-xs text-cg-ink focus:border-cg-royale focus:bg-cg-white focus:outline-none"
                />
              </div>

              <div className="md:col-span-3">
                <button
                  type="button"
                  onClick={() => void handleCalculateDistance()}
                  disabled={isCalculatingDistance}
                  className="inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 bg-cg-royale px-3 text-[11px] font-semibold tracking-[0.1em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire disabled:opacity-50"
                >
                  {isCalculatingDistance ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Navigation className="h-3.5 w-3.5" />
                  )}
                  Calculer km
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 items-end gap-2.5 pt-1 sm:grid-cols-5">
              <div className="space-y-1">
                <label className="flex items-center justify-between text-[10px] font-semibold tracking-[0.1em] text-cg-muted uppercase">
                  <span>Aller (km)</span>
                  {durationMinutes !== null && (
                    <span className="font-mono text-cg-royale normal-case">
                      ~{durationMinutes} min
                    </span>
                  )}
                </label>
                <DecimalInput
                  value={distanceKm}
                  max={9999}
                  ariaLabel="Distance aller en kilomètres"
                  onChangeValue={setDistanceKm}
                  className="h-9 w-full border border-cg-shellstone bg-cg-swan/40 px-3 font-mono text-xs font-semibold text-cg-black focus:border-cg-royale focus:bg-cg-white focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-semibold tracking-[0.1em] text-cg-muted uppercase">
                  Trajet facturé
                </label>
                <div className="grid h-9 grid-cols-2 border border-cg-shellstone bg-cg-swan/40 p-0.5">
                  <button
                    type="button"
                    onClick={() => setTripType("one_way")}
                    className={`inline-flex cursor-pointer items-center justify-center gap-1 text-[10px] font-semibold uppercase transition-colors ${
                      tripType === "one_way"
                        ? "bg-cg-royale text-cg-white"
                        : "text-cg-muted hover:text-cg-black"
                    }`}
                  >
                    <ArrowRight className="h-3 w-3" />
                    Aller
                  </button>
                  <button
                    type="button"
                    onClick={() => setTripType("round_trip")}
                    className={`inline-flex cursor-pointer items-center justify-center gap-1 text-[10px] font-semibold uppercase transition-colors ${
                      tripType === "round_trip"
                        ? "bg-cg-royale text-cg-white"
                        : "text-cg-muted hover:text-cg-black"
                    }`}
                  >
                    <ArrowLeftRight className="h-3 w-3" />
                    A/R
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-semibold tracking-[0.1em] text-cg-muted uppercase">
                  Tarif / km (€)
                </label>
                <DecimalInput
                  value={ratePerKm}
                  max={50}
                  ariaLabel="Tarif au kilomètre en euros"
                  onChangeValue={setRatePerKm}
                  className="h-9 w-full border border-cg-shellstone bg-cg-swan/40 px-3 font-mono text-xs font-semibold text-cg-black focus:border-cg-royale focus:bg-cg-white focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-semibold tracking-[0.1em] text-cg-muted uppercase">
                  Péages (€)
                </label>
                <DecimalInput
                  value={tollsEuros}
                  max={5000}
                  ariaLabel="Péages et frais annexes en euros"
                  onChangeValue={setTollsEuros}
                  className="h-9 w-full border border-cg-shellstone bg-cg-swan/40 px-3 font-mono text-xs font-semibold text-cg-black focus:border-cg-royale focus:bg-cg-white focus:outline-none"
                />
              </div>

              <div className="col-span-2 flex flex-col items-end justify-end pb-0.5 sm:col-span-1">
                <span className="font-mono text-[10px] text-cg-muted">
                  {effectiveTravelKm} km
                  {tollsEuros > 0 ? ` + ${formatEuro(tollsEuros)}` : ""}
                </span>
                <span
                  className={`text-lg font-semibold tabular-nums ${
                    travelCost > 0 ? "text-cg-royale" : "text-cg-muted/50"
                  }`}
                >
                  {formatEuro(travelCost)}
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* COLONNE DROITE : TOTAL GÉNÉRAL + RÉCAPITULATIF */}
        <aside className="flex min-h-0 flex-col justify-between gap-3 border border-cg-royale bg-cg-royale p-4 text-cg-white sm:p-5 xl:col-span-4">
          <div className="space-y-3">
          <div className="border-b border-cg-white/15 pb-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold tracking-[0.22em] text-cg-quicksand uppercase">
                Total Général
              </span>
              {totalEstimatedHours > 0 && (
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-cg-white/80">
                  <Clock className="h-3 w-3 text-cg-quicksand" />
                  {totalEstimatedHours} h
                </span>
              )}
            </div>
            <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums">
              {formatEuro(grandTotal)}
            </p>
            {discountAmount > 0 && (
              <p className="mt-1 font-mono text-[11px] text-cg-quicksand">
                Brut {formatEuro(rawTotal)} − Remise{" "}
                {formatEuro(discountAmount)}
              </p>
            )}
          </div>

          {/* Remise commerciale */}
          <div className="flex items-center justify-between gap-2 border border-cg-white/15 bg-cg-white/5 px-3 py-2">
            <span className="text-[10px] font-semibold tracking-[0.16em] text-cg-white/80 uppercase">
              Remise
            </span>
            <div className="flex items-center gap-1.5">
              <div className="inline-flex border border-cg-white/20 p-0.5">
                <button
                  type="button"
                  onClick={() => setDiscountType("percent")}
                  className={`cursor-pointer px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
                    discountType === "percent"
                      ? "bg-cg-quicksand text-cg-black"
                      : "text-cg-white/75 hover:text-cg-white"
                  }`}
                >
                  %
                </button>
                <button
                  type="button"
                  onClick={() => setDiscountType("fixed")}
                  className={`cursor-pointer px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
                    discountType === "fixed"
                      ? "bg-cg-quicksand text-cg-black"
                      : "text-cg-white/75 hover:text-cg-white"
                  }`}
                >
                  €
                </button>
              </div>
              <DecimalInput
                value={discountValue}
                max={discountType === "percent" ? 100 : 99999}
                ariaLabel="Montant de la remise"
                onChangeValue={setDiscountValue}
                className="w-16 border border-cg-white/25 bg-cg-white/10 px-2 py-1 text-right font-mono text-xs font-semibold text-cg-white focus:border-cg-quicksand focus:outline-none"
              />
            </div>
          </div>

          {/* Détail des lignes */}
          <div className="flex min-h-0 flex-1 flex-col space-y-2">
            <h2 className="flex shrink-0 items-center gap-1.5 text-[10px] font-semibold tracking-[0.2em] text-cg-white/75 uppercase">
              <Receipt className="h-3.5 w-3.5 text-cg-quicksand" />
              Récapitulatif détaillé
            </h2>

            {selectedItems.length === 0 && travelCost <= 0 ? (
              <p className="border border-dashed border-cg-white/25 px-3 py-4 text-center text-xs text-cg-white/65">
                Renseignez une durée ou un déplacement pour afficher le détail
                du devis.
              </p>
            ) : (
              <div className="min-h-0 flex-1 divide-y divide-cg-white/10 overflow-y-auto pr-1">
                {selectedItems.map((item) => (
                  <div
                    key={item.service.id}
                    className="space-y-0.5 py-2 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-cg-white">
                        {item.service.title}
                      </span>
                      <span className="shrink-0 font-mono text-xs font-semibold text-cg-quicksand tabular-nums">
                        {formatEuro(item.subtotal)}
                      </span>
                    </div>
                    <p className="text-[11px] text-cg-white/70">
                      {[
                        item.quantities.fullDays > 0
                          ? `${item.quantities.fullDays} j. (${formatEuro(item.fullDayTotal)})`
                          : null,
                        item.quantities.halfDays > 0
                          ? `${item.quantities.halfDays} ½ j. (${formatEuro(item.halfDayTotal)})`
                          : null,
                        item.quantities.extraHours > 0
                          ? `${item.quantities.extraHours} h (${formatEuro(item.hourlyTotal)})`
                          : null,
                        item.quantities.halfHours > 0
                          ? `${item.quantities.halfHours} ½ h (${formatEuro(item.halfHourTotal)})`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                ))}

                {travelCost > 0 && (
                  <div className="space-y-0.5 py-2 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-cg-white">
                        Déplacement (
                        {tripType === "round_trip"
                          ? "Aller-retour"
                          : "Aller simple"}
                        )
                      </span>
                      <span className="shrink-0 font-mono text-xs font-semibold text-cg-quicksand tabular-nums">
                        {formatEuro(travelCost)}
                      </span>
                    </div>
                    <p className="truncate text-[11px] text-cg-white/70">
                      {effectiveTravelKm} km × {formatEuro(ratePerKm)}/km
                      {tollsEuros > 0
                        ? ` + ${formatEuro(tollsEuros)} péages`
                        : ""}
                      {destinationAddress.trim()
                        ? ` · ${destinationAddress.trim()}`
                        : ""}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
          </div>

          {/* Actions */}
          <div className="flex shrink-0 flex-col gap-2 border-t border-cg-white/15 pt-3">
            <button
              type="button"
              onClick={handleSendToComptabilite}
              className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 bg-cg-quicksand px-4 text-xs font-semibold tracking-[0.12em] text-cg-black uppercase transition-colors hover:bg-cg-white"
            >
              <Send className="h-3.5 w-3.5" />
              Envoyer en comptabilité
            </button>
            <button
              type="button"
              onClick={() => void handleCopySummary()}
              className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 border border-cg-white/40 bg-cg-white/10 px-4 text-xs font-semibold tracking-[0.12em] text-cg-white uppercase transition-colors hover:border-cg-white hover:bg-cg-white hover:text-cg-royale"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copied ? "Récapitulatif copié" : "Copier le récapitulatif"}
            </button>
            <button
              type="button"
              onClick={resetAll}
              disabled={grandTotal === 0 && !destinationAddress}
              className="inline-flex h-9 w-full cursor-pointer items-center justify-center gap-2 border border-cg-white/20 px-4 text-[11px] font-semibold tracking-[0.12em] text-cg-white/75 uppercase transition-colors hover:border-cg-white/60 hover:text-cg-white disabled:pointer-events-none disabled:opacity-35"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Réinitialiser
            </button>
          </div>
        </aside>
      </div>

      {/* MODALE PARAMÈTRES VÉHICULE & CARBURANT */}
      {showVehicleModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-cg-black/60 p-4 backdrop-blur-[1px]"
          onClick={() => setShowVehicleModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Paramètres véhicule et carburant"
        >
          <div
            className="w-full max-w-lg border border-cg-shellstone bg-cg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-cg-shellstone bg-cg-royale px-5 py-3.5 text-cg-white">
              <div className="flex items-center gap-2">
                <Settings className="h-4 w-4 text-cg-quicksand" />
                <h2 className="text-xs font-semibold tracking-[0.16em] uppercase">
                  Paramètres véhicule &amp; carburant
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowVehicleModal(false)}
                aria-label="Fermer les paramètres"
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center text-cg-white/80 hover:text-cg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="space-y-1.5">
                <label className="block text-[10px] font-semibold tracking-[0.14em] text-cg-muted uppercase">
                  Carburant / Motorisation
                </label>
                <div className="grid grid-cols-3 gap-1 border border-cg-shellstone bg-cg-swan/50 p-1">
                  {(
                    [
                      { id: "essence", label: "Essence", icon: Fuel },
                      { id: "diesel", label: "Diesel", icon: Fuel },
                      { id: "electrique", label: "Électrique", icon: Zap },
                    ] as const
                  ).map((opt) => {
                    const active = vehicleSettings.fuelType === opt.id;
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          updateVehicleSettings({ fuelType: opt.id })
                        }
                        className={`inline-flex cursor-pointer items-center justify-center gap-1.5 py-2 text-xs font-semibold uppercase transition-colors ${
                          active
                            ? "bg-cg-royale text-cg-white"
                            : "text-cg-muted hover:text-cg-black"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="block text-[10px] font-semibold tracking-[0.14em] text-cg-muted uppercase">
                    Consommation (
                    {vehicleSettings.fuelType === "electrique" ? "kWh" : "L"}/100
                    km)
                  </label>
                  <DecimalInput
                    value={vehicleSettings.consumptionPer100}
                    max={50}
                    ariaLabel="Consommation réelle aux 100 kilomètres"
                    onChangeValue={(val) =>
                      updateVehicleSettings({ consumptionPer100: val })
                    }
                    className="h-10 w-full border border-cg-shellstone bg-cg-swan/40 px-3 font-mono text-sm font-semibold text-cg-black focus:border-cg-royale focus:bg-cg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-semibold tracking-[0.14em] text-cg-muted uppercase">
                    Usure / entretien (€/km)
                  </label>
                  <DecimalInput
                    value={vehicleSettings.wearPerKm}
                    max={5}
                    ariaLabel="Usure et entretien en euros par kilomètre"
                    onChangeValue={(val) =>
                      updateVehicleSettings({ wearPerKm: val })
                    }
                    className="h-10 w-full border border-cg-shellstone bg-cg-swan/40 px-3 font-mono text-sm font-semibold text-cg-black focus:border-cg-royale focus:bg-cg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2.5 border border-cg-shellstone bg-cg-swan/40 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold tracking-[0.14em] text-cg-muted uppercase">
                    Prix à la pompe (
                    {vehicleSettings.fuelType === "electrique"
                      ? "€/kWh"
                      : "€/L"}
                    )
                  </span>
                  <span className="font-mono text-[10px] text-cg-royale">
                    {fuelPrices.source === "gouv"
                      ? `API gouv (${fuelPrices.updatedDate})`
                      : "Tarif de référence"}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateVehicleSettings({ manualFuelPrice: null })
                    }
                    className={`cursor-pointer border px-3 py-2 text-xs font-semibold transition-colors ${
                      vehicleSettings.manualFuelPrice === null
                        ? "border-cg-royale bg-cg-royale text-cg-white"
                        : "border-cg-shellstone bg-cg-white text-cg-muted hover:text-cg-black"
                    }`}
                  >
                    Auto ·{" "}
                    {(vehicleSettings.fuelType === "essence"
                      ? fuelPrices.essencePerLiter
                      : vehicleSettings.fuelType === "diesel"
                        ? fuelPrices.dieselPerLiter
                        : fuelPrices.electricPerKwh
                    )
                      .toFixed(2)
                      .replace(".", ",")}{" "}
                    €
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateVehicleSettings({
                        manualFuelPrice: getEffectiveFuelUnitPrice(
                          vehicleSettings,
                          fuelPrices
                        ),
                      })
                    }
                    className={`cursor-pointer border px-3 py-2 text-xs font-semibold transition-colors ${
                      vehicleSettings.manualFuelPrice !== null
                        ? "border-cg-quicksand bg-cg-quicksand text-cg-black"
                        : "border-cg-shellstone bg-cg-white text-cg-muted hover:text-cg-black"
                    }`}
                  >
                    Prix manuel
                  </button>
                </div>

                {vehicleSettings.manualFuelPrice !== null && (
                  <DecimalInput
                    value={vehicleSettings.manualFuelPrice}
                    max={10}
                    ariaLabel="Prix manuel du carburant"
                    onChangeValue={(val) =>
                      updateVehicleSettings({ manualFuelPrice: val })
                    }
                    className="h-10 w-full border border-cg-shellstone bg-cg-white px-3 font-mono text-sm font-semibold text-cg-black focus:border-cg-royale focus:outline-none"
                  />
                )}
              </div>

              <div className="flex items-center justify-between gap-2 border border-cg-royale/25 bg-cg-royale/5 p-3">
                <span className="font-mono text-xs text-cg-muted">
                  ({vehicleSettings.consumptionPer100} / 100) ×{" "}
                  {getEffectiveFuelUnitPrice(
                    vehicleSettings,
                    fuelPrices
                  ).toFixed(2)}{" "}
                  € + {vehicleSettings.wearPerKm.toFixed(2)} €
                </span>
                <span className="shrink-0 text-base font-semibold text-cg-royale tabular-nums">
                  {ratePerKm.toFixed(3).replace(".", ",")} €/km
                </span>
              </div>
            </div>

            <div className="flex justify-end border-t border-cg-shellstone px-5 py-3.5">
              <button
                type="button"
                onClick={() => setShowVehicleModal(false)}
                className="h-9 cursor-pointer bg-cg-royale px-5 text-xs font-semibold tracking-[0.12em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
