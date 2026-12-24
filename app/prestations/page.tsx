import type { Metadata } from "next";
import { PrestationsCatalog } from "@/components/PrestationsCatalog";

export const metadata: Metadata = {
  title: "Prestations Photo & Vidéo",
  description:
    "Découvrez l'ensemble des prestations CG Audiovisuel : photographie équestre, vidéo, mariage et sports collectifs.",
};

interface PrestationsPageProps {
  readonly searchParams: Promise<{ readonly prestation?: string }>;
}

export default async function PrestationsPage({
  searchParams,
}: PrestationsPageProps) {
  const { prestation } = await searchParams;

  return (
    <div className="min-h-screen bg-cg-swan pt-20">
      <section className="mx-auto max-w-7xl px-5 py-6 sm:px-8 sm:py-8 lg:px-10">
        <div className="mb-5 flex flex-col justify-between gap-2 border-b border-cg-shellstone pb-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.22em] text-cg-royale uppercase">
              CG Audiovisuel
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-cg-black sm:text-3xl">
              Prestations Photo &amp; Vidéo
            </h1>
          </div>
          <p className="text-xs text-cg-muted">
            Sélectionnez une catégorie à gauche pour consulter le détail.
          </p>
        </div>

        <PrestationsCatalog initialPrestationId={prestation} />
      </section>
    </div>
  );
}
