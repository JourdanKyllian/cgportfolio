import type { Metadata } from "next";
import { GaleriesClient } from "@/components/GaleriesClient";
import { getPublicDisciplines, getPublicProjects } from "@/lib/services/portfolio";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Portfolio & Reportages",
  description:
    "Découvrez les reportages photo et vidéo équestres de CG Audiovisuel : concours CSO, dressage, élevages et portraits.",
};

interface GaleriesPageProps {
  readonly searchParams: Promise<{ readonly discipline?: string }>;
}

export default async function GaleriesPage({ searchParams }: GaleriesPageProps) {
  const { discipline } = await searchParams;
  const [disciplines, projects] = await Promise.all([
    getPublicDisciplines(),
    getPublicProjects(),
  ]);

  const initialDisciplineSlug =
    discipline && disciplines.some((d) => d.slug === discipline)
      ? discipline
      : "tous";

  return (
    <GaleriesClient
      disciplines={disciplines}
      projects={projects}
      initialDisciplineSlug={initialDisciplineSlug}
    />
  );
}
