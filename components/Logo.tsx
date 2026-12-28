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
      <img
        src={inverted ? "/images/cg-logo-light.png" : "/images/cg-logo.png"}
        alt="CG Audiovisuel"
        className="h-10 w-auto object-contain transition-opacity duration-200 group-hover:opacity-90 sm:h-11"
      />
    </Link>
  );
}
