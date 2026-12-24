import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, MapPin } from "lucide-react";
import { getMediaUrl } from "@/lib/storage";
import { STUDIO_CONTACT } from "@/lib/data/editorial";

export const metadata: Metadata = {
  title: "À propos",
  description:
    "Découvrez la démarche éditoriale et la vision de CG Audiovisuel, studio de photographie et vidéo dédié à l'univers équestre.",
};

export default function AProposPage() {
  return (
    <div className="pt-20">
      {/* En-tête éditorial concis */}
      <section className="border-b border-cg-shellstone bg-cg-swan py-10 sm:py-12">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6">
              <p className="text-[11px] font-semibold tracking-[0.22em] text-cg-royale uppercase">
                À propos du studio
              </p>
              <h1 className="mt-2.5 text-3xl font-semibold text-cg-black sm:text-4xl">
                Une écriture visuelle sobre au service du monde équestre.
              </h1>
              <p className="mt-4 text-sm leading-relaxed text-cg-muted sm:text-base">
                Fondé par passion pour la précision du geste sportif et le calme
                des écuries, <strong className="font-semibold text-cg-black">CG Audiovisuel</strong>{" "}
                documente les concours, les élevages et les cavaliers avec une
                esthétique intemporelle, portée par le noir et blanc contrasté.
              </p>

              <div className="mt-5 flex items-center gap-2 text-xs font-medium text-cg-royale">
                <MapPin className="h-4 w-4 text-cg-royale" />
                <span>{STUDIO_CONTACT.location}</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="aspect-[16/10] overflow-hidden border border-cg-shellstone bg-cg-black">
                <img
                  src={getMediaUrl("/images/portrait-elevage.jpg")}
                  alt="Portrait équin en noir et blanc — CG Audiovisuel"
                  className="h-full w-full object-cover grayscale contrast-110"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Valeurs & Approche */}
      <section className="bg-cg-white py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="grid gap-10 md:grid-cols-3">
            <div className="border-t border-cg-shellstone pt-6">
              <span className="text-xs font-semibold tracking-[0.2em] text-cg-quicksand uppercase">
                01 — Regard
              </span>
              <h2 className="mt-2 text-xl font-semibold text-cg-black">
                Respect du cheval &amp; du rythme
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-cg-muted">
                Travailler en bord de piste ou dans la cour d’un haras exige
                discrétion, anticipation et connaissance du cheval pour capturer
                l’instant sans jamais perturber la préparation.
              </p>
            </div>

            <div className="border-t border-cg-shellstone pt-6">
              <span className="text-xs font-semibold tracking-[0.2em] text-cg-quicksand uppercase">
                02 — Esthétique
              </span>
              <h2 className="mt-2 text-xl font-semibold text-cg-black">
                Noir &amp; blanc contrasté
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-cg-muted">
                Écarter le superflu pour ne garder que la ligne, la tension
                musculaire, la lumière rasante et la relation entre le cavalier
                et sa monture.
              </p>
            </div>

            <div className="border-t border-cg-shellstone pt-6">
              <span className="text-xs font-semibold tracking-[0.2em] text-cg-quicksand uppercase">
                03 — Exigence
              </span>
              <h2 className="mt-2 text-xl font-semibold text-cg-black">
                Livraison fiable &amp; soignée
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-cg-muted">
                Chaque reportage fait l’objet d’un tri sélectif et d’un
                traitement homogène afin d’offrir aux organisateurs, éleveurs et
                cavaliers des images immédiatement exploitables.
              </p>
            </div>
          </div>

          {/* Encadré vers les Prestations & Portfolio */}
          <div className="mt-14 flex flex-col justify-between gap-6 border border-cg-shellstone bg-cg-swan p-7 sm:flex-row sm:items-center sm:p-10">
            <div className="max-w-xl">
              <p className="text-[11px] font-semibold tracking-[0.2em] text-cg-sapphire uppercase">
                Découvrir nos accompagnements
              </p>
              <h3 className="mt-2 text-xl font-semibold text-cg-black sm:text-2xl">
                Vous souhaitez connaître nos formats photo &amp; vidéo ?
              </h3>
              <p className="mt-2 text-sm text-cg-muted">
                Consultez le détail de nos prestations dédiées aux concours,
                élevages et portraits, ou parcourez nos derniers reportages.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/prestations"
                className="inline-flex h-11 items-center gap-2 bg-cg-royale px-6 text-xs font-semibold tracking-[0.12em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire"
              >
                Voir les prestations
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/galeries"
                className="inline-flex h-11 items-center gap-2 border border-cg-shellstone bg-cg-white px-6 text-xs font-semibold tracking-[0.12em] text-cg-ink uppercase transition-colors hover:border-cg-sapphire"
              >
                Portfolio
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
