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
      className={`group inline-flex items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cg-sapphire ${className}`}
    >
      <span
        className={`inline-flex items-center justify-center transition-opacity duration-200 group-hover:opacity-90 ${
          inverted ? "bg-cg-white/95 px-2.5 py-1 shadow-sm" : ""
        }`}
      >
        <img
          src="/images/cg-logo.png"
          alt="CG Audiovisuel"
          className={
            inverted
              ? "h-8 w-auto object-contain sm:h-9"
              : "h-10 w-auto object-contain sm:h-11"
          }
        />
      </span>
    </Link>
  );
}
