"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  Clapperboard,
  Heart,
  Trophy,
} from "lucide-react";
import {
  PRESTATION_CATEGORIES,
  type CatalogPrestationCategory,
  type CatalogPrestationItem,
} from "@/lib/data/prestationsCatalog";

const CATEGORY_ICONS: Record<string, typeof Camera> = {
  photographie: Camera,
  video: Clapperboard,
  mariage: Heart,
  "sports-collectifs": Trophy,
};

interface PrestationsCatalogProps {
  readonly initialPrestationId?: string;
}

export function PrestationsCatalog({
  initialPrestationId,
}: PrestationsCatalogProps) {
  const initialSelection = (() => {
    if (initialPrestationId) {
      for (const cat of PRESTATION_CATEGORIES) {
        const found = cat.items.find(
          (item) =>
            item.id === initialPrestationId ||
            item.subject.toLowerCase().includes(initialPrestationId.toLowerCase())
        );
        if (found) return { categoryId: cat.id, itemId: found.id };
      }
    }
    return {
      categoryId: PRESTATION_CATEGORIES[0].id,
      itemId: PRESTATION_CATEGORIES[0].items[0].id,
    };
  })();

  const [openCategoryId, setOpenCategoryId] = useState<string>(
    initialSelection.categoryId
  );
  const [selectedItemId, setSelectedItemId] = useState<string>(
    initialSelection.itemId
  );

  const activeSelection: {
    category: CatalogPrestationCategory;
    item: CatalogPrestationItem;
  } = (() => {
    for (const cat of PRESTATION_CATEGORIES) {
      const found = cat.items.find((i) => i.id === selectedItemId);
      if (found) return { category: cat, item: found };
    }
    return {
      category: PRESTATION_CATEGORIES[0],
      item: PRESTATION_CATEGORIES[0].items[0],
    };
  })();

  const ActiveIcon = CATEGORY_ICONS[activeSelection.category.id] ?? Camera;

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
      {/* Bandeau gauche : Catégories & Titres des prestations */}
      <aside
        aria-label="Catalogue des prestations"
        className="border border-cg-shellstone bg-cg-white lg:col-span-5"
      >
        <div className="border-b border-cg-shellstone bg-cg-royale px-4 py-3 text-cg-white">
          <p className="text-[10px] font-semibold tracking-[0.2em] text-cg-quicksand uppercase">
            Domaines d&apos;intervention
          </p>
        </div>

        <div className="divide-y divide-cg-shellstone">
          {PRESTATION_CATEGORIES.map((category) => {
            const Icon = CATEGORY_ICONS[category.id] ?? Camera;
            const isOpen = openCategoryId === category.id;

            return (
              <div key={category.id}>
                <button
                  type="button"
                  onClick={() =>
                    setOpenCategoryId((prev) =>
                      prev === category.id ? "" : category.id
                    )
                  }
                  aria-expanded={isOpen}
                  className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors ${
                    isOpen
                      ? "bg-cg-swan text-cg-royale"
                      : "bg-cg-white text-cg-black hover:bg-cg-swan/60"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center ${
                        isOpen
                          ? "bg-cg-royale text-cg-quicksand"
                          : "border border-cg-shellstone bg-cg-swan text-cg-royale"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-xs font-semibold tracking-[0.05em] uppercase">
                      {category.label}
                    </span>
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                      isOpen ? "rotate-180 text-cg-royale" : "text-cg-muted"
                    }`}
                  />
                </button>

                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-250 ease-out ${
                    isOpen
                      ? "grid-rows-[1fr] opacity-100"
                      : "pointer-events-none grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="border-t border-cg-shellstone/60 bg-cg-swan/40 px-2.5 py-1.5">
                      <ul className="space-y-0.5">
                        {category.items.map((item) => {
                          const isSelected = item.id === activeSelection.item.id;
                          return (
                            <li key={item.id}>
                              <button
                                type="button"
                                tabIndex={isOpen ? 0 : -1}
                                onClick={() => setSelectedItemId(item.id)}
                                className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs transition-colors ${
                                  isSelected
                                    ? "border-l-2 border-cg-quicksand bg-cg-royale font-semibold text-cg-white"
                                    : "text-cg-ink hover:bg-cg-white hover:text-cg-royale"
                                }`}
                              >
                                <span>{item.title}</span>
                                {isSelected && (
                                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-cg-quicksand" />
                                )}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Panneau droit : Détail compact et lisible sans scroll */}
      <div className="border border-cg-shellstone bg-cg-white lg:col-span-7">
        <div className="border-b border-cg-shellstone bg-cg-swan/60 px-6 py-5">
          <div className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.2em] text-cg-royale uppercase">
            <ActiveIcon className="h-3.5 w-3.5 text-cg-quicksand" />
            <span>{activeSelection.category.label}</span>
          </div>
          <h2 className="mt-1.5 text-xl font-semibold text-cg-black sm:text-2xl">
            {activeSelection.item.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-cg-muted">
            {activeSelection.item.summary}
          </p>
        </div>

        <div className="space-y-5 p-6">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.16em] text-cg-royale uppercase">
              Ce que comprend l&apos;accompagnement
            </p>
            <ul className="mt-3 space-y-2">
              {activeSelection.item.deliverables.map((deliv) => (
                <li
                  key={deliv}
                  className="flex items-start gap-2.5 text-sm text-cg-ink"
                >
                  <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center bg-cg-royale/10 text-cg-royale">
                    <Check className="h-3 w-3" />
                  </span>
                  <span>{deliv}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-cg-shellstone/70 pt-4">
            <p className="text-[10px] font-semibold tracking-[0.16em] text-cg-royale uppercase">
              Formats &amp; Livrables
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {activeSelection.item.formats.map((format) => (
                <span
                  key={format}
                  className="border border-cg-shellstone bg-cg-swan/60 px-2.5 py-1 text-xs font-medium text-cg-ink"
                >
                  {format}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 border-t border-cg-shellstone pt-4 sm:flex-row sm:items-center">
            <p className="text-xs text-cg-muted">
              Devis sur mesure selon votre lieu et votre calendrier.
            </p>

            <Link
              href={`/contact?objet=${encodeURIComponent(activeSelection.item.subject)}`}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 bg-cg-royale px-5 text-xs font-semibold tracking-[0.14em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire"
            >
              Demander un devis
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
