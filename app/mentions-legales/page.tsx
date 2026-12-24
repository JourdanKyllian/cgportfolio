import type { Metadata } from "next";
import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { getPublicSiteSettings } from "@/lib/services/portfolio";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Mentions légales",
  description:
    "Mentions légales, politique de confidentialité et informations éditeur du site CG Audiovisuel.",
};

export default async function MentionsLegalesPage() {
  const settings = await getPublicSiteSettings();

  return (
    <div className="bg-cg-swan pt-24 pb-20">
      <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-10">
        <header className="border-b border-cg-shellstone pb-6">
          <p className="text-[11px] font-semibold tracking-[0.22em] text-cg-royale uppercase">
            Informations Réglementaires
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-cg-black sm:text-4xl">
            Mentions légales
          </h1>
          <p className="mt-2 text-xs text-cg-muted">
            Conformément aux dispositions des articles 6-III et 19 de la loi
            n°2004-575 du 21 juin 2004 pour la confiance dans l&apos;économie
            numérique (LCEN).
          </p>
        </header>

        <div className="mt-8 space-y-6">
          <section className="border border-cg-shellstone bg-cg-white p-6 sm:p-8">
            <h2 className="text-xs font-semibold tracking-[0.18em] text-cg-royale uppercase">
              1. Éditeur du site
            </h2>
            <div className="mt-3 space-y-1.5 text-sm leading-relaxed text-cg-ink">
              <p>
                Le présent site <strong>CG Audiovisuel</strong> est édité par :
              </p>
              <p>
                <strong>Dénomination :</strong> CG Audiovisuel — Photographie &amp; Vidéo
              </p>
              <p>
                <strong>Zone d&apos;activité :</strong> {settings.location_label}
              </p>
              <p className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-1">
                <a
                  href={`mailto:${settings.contact_email}`}
                  className="inline-flex items-center gap-1.5 font-medium text-cg-royale hover:text-cg-sapphire"
                >
                  <Mail className="h-3.5 w-3.5" />
                  {settings.contact_email}
                </a>
                {settings.phone && (
                  <a
                    href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`}
                    className="inline-flex items-center gap-1.5 font-medium text-cg-royale tabular-nums hover:text-cg-sapphire"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    {settings.phone}
                  </a>
                )}
              </p>
            </div>
          </section>

          <section className="border border-cg-shellstone bg-cg-white p-6 sm:p-8">
            <h2 className="text-xs font-semibold tracking-[0.18em] text-cg-royale uppercase">
              2. Hébergement &amp; Infrastructure
            </h2>
            <div className="mt-3 space-y-2 text-sm leading-relaxed text-cg-ink">
              <p>
                <strong>Hébergement applicatif &amp; stockage médias :</strong>{" "}
                Cloudflare, Inc. (Cloudflare Pages &amp; R2) — 101 Townsend St,
                San Francisco, CA 94107, États-Unis.
              </p>
              <p>
                <strong>Enregistrement du nom de domaine :</strong> OVHcloud —
                2 rue Kellermann, 59100 Roubaix, France.
              </p>
            </div>
          </section>

          <section className="border border-cg-shellstone bg-cg-white p-6 sm:p-8">
            <h2 className="text-xs font-semibold tracking-[0.18em] text-cg-royale uppercase">
              3. Propriété intellectuelle &amp; Droit d&apos;auteur
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-cg-ink">
              L&apos;ensemble des photographies, vidéos, textes, logos,
              graphismes et éléments sonores présentés sur ce site sont la
              propriété exclusive de <strong>CG Audiovisuel</strong> (sauf
              mention contraire). Toute reproduction, représentation,
              modification, publication ou adaptation, totale ou partielle, par
              quelque procédé que ce soit, est strictement interdite sans
              autorisation écrite préalable.
            </p>
          </section>

          <section className="border border-cg-shellstone bg-cg-white p-6 sm:p-8">
            <h2 className="text-xs font-semibold tracking-[0.18em] text-cg-royale uppercase">
              4. Données personnelles (RGPD)
            </h2>
            <div className="mt-3 space-y-2 text-sm leading-relaxed text-cg-ink">
              <p>
                Les informations recueillies via le formulaire de contact (nom,
                adresse e-mail, téléphone optionnel, lieu, dates souhaitées et
                message) sont utilisées exclusivement pour répondre à vos
                demandes de renseignement ou de devis. Elles ne sont ni vendues
                ni cédées à des tiers.
              </p>
              <p>
                Conformément au Règlement Général sur la Protection des Données
                (RGPD) et à la loi « Informatique et Libertés », vous disposez
                d&apos;un droit d&apos;accès, de rectification et de suppression
                de vos données en écrivant à{" "}
                <a
                  href={`mailto:${settings.contact_email}`}
                  className="font-semibold text-cg-royale underline underline-offset-4 hover:text-cg-sapphire"
                >
                  {settings.contact_email}
                </a>
                .
              </p>
            </div>
          </section>

          <section className="border border-cg-shellstone bg-cg-white p-6 sm:p-8">
            <h2 className="text-xs font-semibold tracking-[0.18em] text-cg-royale uppercase">
              5. Cookies &amp; Contenus embarqués
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-cg-ink">
              Ce site n&apos;utilise aucun cookie publicitaire ni traceur
              d&apos;analyse intrusive. Seuls des cookies techniques strictement
              nécessaires au bon fonctionnement (sécurité anti-spam et espace
              d&apos;administration) peuvent être déposés. Les vidéos intégrées
              depuis YouTube sont chargées via le mode de confidentialité
              renforcée (<code>youtube-nocookie.com</code>).
            </p>
          </section>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-cg-shellstone pt-6">
          <Link
            href="/"
            className="text-xs font-semibold tracking-[0.14em] text-cg-muted uppercase transition-colors hover:text-cg-royale"
          >
            ← Retour à l&apos;accueil
          </Link>
          <Link
            href="/contact"
            className="inline-flex h-10 items-center bg-cg-royale px-5 text-xs font-semibold tracking-[0.14em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire"
          >
            Nous contacter
          </Link>
        </div>
      </div>
    </div>
  );
}
