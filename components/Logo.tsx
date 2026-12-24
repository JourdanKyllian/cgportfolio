import Link from "next/link";

interface LogoProps {
  readonly inverted?: boolean;
  readonly className?: string;
}

export function Logo({ inverted = false, className = "" }: LogoProps) {
  return (
    <Link
      href="/"
      aria-label="CG Audiovisuel — Accueil"
      className={`group inline-flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cg-sapphire ${className}`}
    >
      <span
        className={`relative inline-flex items-baseline justify-center px-2.5 py-1 transition-colors duration-300 ${
          inverted
            ? "border border-cg-white/40 bg-cg-black/60 text-cg-white"
            : "bg-cg-black text-cg-white"
        }`}
      >
        <span className="font-serif text-lg leading-none tracking-tight sm:text-xl">
          CG
        </span>
        <span className="ml-0.5 self-start font-sans text-[9px] leading-none opacity-85">
          ©
        </span>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`text-[11px] font-semibold tracking-[0.26em] uppercase transition-colors duration-300 ${
            inverted ? "text-cg-white" : "text-cg-black"
          }`}
        >
          Audiovisuel
        </span>
        <span
          className={`mt-1 text-[9px] font-normal tracking-[0.16em] uppercase transition-colors duration-300 ${
            inverted ? "text-cg-white/75" : "text-cg-muted"
          }`}
        >
          Équestre
        </span>
      </span>
    </Link>
  );
}
