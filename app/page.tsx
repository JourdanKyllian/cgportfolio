import Link from "next/link";
import { Camera, MapPin } from "lucide-react";
import { HeroVideo } from "@/components/HeroVideo";
import {
  getPublicPartners,
  getPublicProjects,
  getPublicSiteSettings,
} from "@/lib/services/portfolio";
import { getHeroMedia, getMediaUrl } from "@/lib/storage";

export const revalidate = 60;

export default async function HomePage() {
  const [settings, projects, partners] = await Promise.all([
    getPublicSiteSettings(),
    getPublicProjects(),
    getPublicPartners(),
  ]);

  const fallbackHero = getHeroMedia();
  const configuredMediaUrl =
    settings.hero_media_url?.trim() ||
    settings.hero_video_url?.trim() ||
    settings.hero_image_url?.trim() ||
    "";
  const configuredIsVideo =
    settings.hero_media_type === "video" || settings.hero_mode === "video";
  const heroMode =
    configuredMediaUrl && configuredIsVideo ? "video" : fallbackHero.mode;
  const heroVideo =
    configuredMediaUrl && configuredIsVideo
      ? getMediaUrl(configuredMediaUrl)
      : fallbackHero.videoSrc;
  const heroPoster =
    configuredMediaUrl && !configuredIsVideo
      ? getMediaUrl(configuredMediaUrl)
      : fallbackHero.posterSrc;

  const recentProjects = projects.slice(0, 4);

  return (
    <>
      <HeroVideo mode={heroMode} videoSrc={heroVideo} posterSrc={heroPoster} />

      {/* 1. Dyptique Éditorial */}
      <section
        id="editorial"
        className="flex min-h-[calc(100vh-5rem)] scroll-mt-20 flex-col justify-center bg-cg-swan py-10 sm:py-12"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="text-[11px] font-semibold tracking-[0.22em] text-cg-sapphire uppercase">
                Signature Visuelle
              </p>
              <h2 className="mt-2.5 text-3xl font-semibold text-cg-black sm:text-4xl">
                La rigueur du geste,{" "}
                <span className="font-normal italic">
                  la lumière de l&apos;instant.
                </span>
              </h2>
            </div>
            <div className="lg:col-span-5">
              <p className="max-w-md text-sm leading-relaxed text-cg-muted">
                Chaque foulée, chaque suspension, chaque silence d&apos;écurie
                mérite une écriture photographique sobre. CG Audiovisuel
                accompagne cavaliers, organisateurs de concours et éleveurs
                partout en France.
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-12 lg:mt-10 lg:gap-8">
            <figure className="group md:col-span-7">
              <div className="h-[36vh] min-h-[220px] max-h-[420px] w-full overflow-hidden bg-cg-shellstone/40">
                <img
                  src={getMediaUrl("/images/dyptique-dressage.jpg")}
                  alt="Reprise de dressage en noir et blanc — cheval gris et cavalier"
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
              </div>
              <figcaption className="mt-2.5 flex items-center justify-between text-xs text-cg-muted">
                <span>Dressage — Carrière d&apos;honneur</span>
                <span className="tabular-nums">Série Noir &amp; Blanc</span>
              </figcaption>
            </figure>

            <figure className="group md:col-span-5 md:mt-6">
              <div className="h-[36vh] min-h-[220px] max-h-[396px] w-full overflow-hidden bg-cg-shellstone/40">
                <img
                  src={getMediaUrl("/images/dyptique-detail.jpg")}
                  alt="Détail des membres et sabots d'un cheval dans le sable"
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
              </div>
              <figcaption className="mt-2.5 flex items-center justify-between text-xs text-cg-muted">
                <span>Matière &amp; précision du mouvement</span>
                <span className="tabular-nums">Reportage Terrain</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* 2. Portfolio Éditorial — Derniers Reportages */}
      <section className="border-t border-cg-shellstone/80 bg-cg-white py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.22em] text-cg-sapphire uppercase">
                Portfolio Éditorial
              </p>
              <h2 className="mt-3 text-3xl font-semibold text-cg-black sm:text-4xl">
                Reportages Récents
              </h2>
            </div>
            <Link
              href="/galeries"
              className="text-xs font-semibold tracking-[0.14em] text-cg-royale uppercase underline-offset-4 transition-colors hover:text-cg-sapphire hover:underline"
            >
              Voir tous les reportages
            </Link>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-2">
            {recentProjects.map((project) => {
              const photoCount = project.project_media?.length ?? 0;
              return (
                <Link
                  key={project.slug}
                  href={`/galeries/${project.slug}`}
                  className="group flex flex-col border border-cg-shellstone bg-cg-white transition-colors duration-200 hover:border-cg-sapphire"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-cg-black">
                    <img
                      src={getMediaUrl(project.cover_url)}
                      alt={project.title}
                      className="h-full w-full object-cover grayscale contrast-105 transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    />
                    {project.discipline?.name && (
                      <span className="absolute top-4 left-4 bg-cg-royale/95 px-3 py-1 text-[10px] font-semibold tracking-[0.18em] text-cg-quicksand uppercase">
                        {project.discipline.name}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-cg-muted">
                        {project.location && (
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-cg-sapphire" />
                            {project.location}
                          </span>
                        )}
                        {project.event_date && (
                          <span className="tabular-nums">{project.event_date}</span>
                        )}
                      </div>

                      <h3 className="mt-2.5 text-xl font-semibold text-cg-black transition-colors group-hover:text-cg-royale">
                        {project.title}
                      </h3>

                      {project.summary && (
                        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-cg-muted">
                          {project.summary}
                        </p>
                      )}
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-cg-shellstone/60 pt-4 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-cg-muted tabular-nums">
                        <Camera className="h-3.5 w-3.5 text-cg-quicksand" />
                        {photoCount} {photoCount > 1 ? "médias" : "média"}
                      </span>
                      <span className="font-semibold tracking-[0.12em] text-cg-royale uppercase group-hover:text-cg-sapphire">
                        Ouvrir le reportage
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Partenaires / Clients prestigieux (affiché dès qu'au moins 1 partenaire est actif) */}
      {partners.length > 0 && (
        <section className="border-t border-cg-shellstone/80 bg-cg-swan py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <p className="text-center text-[11px] font-semibold tracking-[0.22em] text-cg-sapphire uppercase">
              Confiance &amp; Rayonnements
            </p>
            <h2 className="mt-3 text-center text-2xl font-semibold text-cg-black sm:text-3xl">
              Ils ont choisi CG Audiovisuel pour développer leur visibilité
            </h2>
            <div className="mt-10 grid grid-cols-2 items-center gap-8 sm:grid-cols-3 lg:grid-cols-5">
              {partners.map((partner) => (
                <a
                  key={partner.id}
                  href={partner.website_url || "#"}
                  target={partner.website_url ? "_blank" : undefined}
                  rel={partner.website_url ? "noopener noreferrer" : undefined}
                  className="flex h-20 items-center justify-center border border-cg-shellstone/60 bg-cg-swan/50 px-5 transition-colors hover:border-cg-sapphire"
                >
                  {partner.logo_url ? (
                    <img
                      src={getMediaUrl(partner.logo_url)}
                      alt={partner.name}
                      className="max-h-10 w-auto object-contain grayscale transition-all hover:grayscale-0"
                    />
                  ) : (
                    <span className="text-xs font-semibold tracking-[0.14em] text-cg-ink uppercase">
                      {partner.name}
                    </span>
                  )}
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. Rappel Prestations vers /prestations */}
      <section className="border-t border-cg-shellstone bg-cg-royale py-20 text-cg-white sm:py-24">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-5 sm:px-8 lg:flex-row lg:items-center lg:px-10">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold tracking-[0.22em] text-cg-quicksand uppercase">
              Photo &amp; Vidéo
            </p>
            <h2 className="mt-3 text-3xl font-semibold text-cg-white sm:text-4xl">
              Besoin d&apos;un accompagnement pour votre projet ?
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-cg-white/80 sm:text-base">
              Découvrez l&apos;ensemble de nos prestations ou demandez un devis
              sur mesure adapté à vos besoins.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3.5">
            <Link
              href="/prestations"
              className="inline-flex h-12 shrink-0 items-center justify-center border border-cg-white bg-cg-white px-7 text-xs font-semibold tracking-[0.14em] text-cg-royale uppercase transition-colors duration-200 hover:border-cg-black hover:bg-cg-black hover:text-cg-white"
            >
              Voir nos prestations
            </Link>
            <Link
              href="/contact"
              className="inline-flex h-12 shrink-0 items-center justify-center border border-cg-white/50 px-7 text-xs font-semibold tracking-[0.14em] text-cg-white uppercase transition-colors duration-200 hover:border-cg-white hover:bg-cg-white/10"
            >
              Demander un devis
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
