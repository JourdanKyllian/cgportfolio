"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";

interface HeroVideoProps {
  readonly mode?: "image" | "video";
  readonly videoSrc: string | null;
  readonly posterSrc: string;
}

const DEFAULT_HERO_POSTER = "/images/hero-poster.jpg";

export function HeroVideo({ mode = "image", videoSrc, posterSrc }: HeroVideoProps) {
  const [videoError, setVideoError] = useState(false);
  const [posterError, setPosterError] = useState(false);
  const resolvedPoster = posterError || !posterSrc ? DEFAULT_HERO_POSTER : posterSrc;
  const showVideo = mode === "video" && Boolean(videoSrc) && !videoError;

  return (
    <section
      aria-label="Présentation CG Audiovisuel"
      className="relative flex h-[100svh] min-h-[520px] max-h-[1080px] w-full items-end overflow-hidden bg-cg-black text-cg-white sm:min-h-[600px]"
    >
      {/* Photo HD par défaut (affichée tant que la vidéo n'est pas prête ou si aucune vidéo n'est configurée) */}
      <img
        src={resolvedPoster}
        alt="Cavalier et cheval en concours de saut d'obstacles"
        onError={() => {
          if (resolvedPoster !== DEFAULT_HERO_POSTER) {
            setPosterError(true);
          }
        }}
        className="animate-hero-drift absolute inset-0 h-full w-full object-cover object-center sm:object-[center_35%]"
      />

      {showVideo && videoSrc && (
        <video
          key={videoSrc}
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          poster={resolvedPoster}
          onError={() => setVideoError(true)}
          className="absolute inset-0 h-full w-full object-cover object-center sm:object-[center_35%]"
        >
          <source src={videoSrc} type="video/mp4" />
        </video>
      )}

      {/* Dégradé éditorial pour contraste garanti */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/30 to-black/75"
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-16 sm:px-8 sm:pb-20 lg:px-10 lg:pb-24">
        <div className="max-w-3xl">
          <p className="text-[11px] font-medium tracking-[0.26em] text-cg-quicksand uppercase sm:text-xs">
            CG Audiovisuel — Photographie &amp; Vidéo Équestre
          </p>

          <h1 className="mt-5 text-3xl font-semibold tracking-tight text-cg-white sm:text-5xl lg:text-[3.5rem] lg:leading-[1.1]">
            L&apos;exigence du regard au service de vos événements &amp; élevages.
          </h1>

          <p className="mt-5 max-w-xl text-sm leading-relaxed text-cg-white/85 sm:text-base">
            Concours CSO, dressage, reportages de haras et portraits en noir et
            blanc — capturés avec rigueur et justesse.
          </p>

          <div className="mt-9 flex flex-col gap-3.5 sm:flex-row sm:items-center">
            <Link
              href="/galeries"
              className="inline-flex h-12 items-center justify-center gap-2 bg-cg-royale px-7 text-xs font-semibold tracking-[0.14em] text-cg-white uppercase transition-colors duration-200 hover:bg-cg-sapphire focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cg-white"
            >
              Découvrir le portfolio
              <ArrowUpRight className="h-4 w-4" />
            </Link>

            <Link
              href="/contact"
              className="inline-flex h-12 items-center justify-center border border-cg-white/60 bg-transparent px-7 text-xs font-semibold tracking-[0.14em] text-cg-white uppercase transition-colors duration-200 hover:border-cg-white hover:bg-cg-white hover:text-cg-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cg-white"
            >
              Réserver une prestation
            </Link>
          </div>
        </div>

        <a
          href="#editorial"
          onClick={(e) => {
            e.preventDefault();
            document
              .getElementById("editorial")
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
          aria-label="Défiler vers la présentation"
          className="mt-12 inline-flex items-center gap-2.5 text-[11px] font-medium tracking-[0.22em] text-cg-white/75 uppercase transition-colors hover:text-cg-white sm:absolute sm:right-8 sm:bottom-20 sm:mt-0 lg:right-10 lg:bottom-24"
        >
          <span>Explorer</span>
          <ArrowDown className="h-3.5 w-3.5" />
        </a>
      </div>
    </section>
  );
}
