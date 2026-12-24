import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { SocialLinks } from "@/components/SocialLinks";
import { STUDIO_CONTACT } from "@/lib/data/editorial";

interface FooterProps {
  readonly phone?: string;
  readonly email?: string;
  readonly socialLinks?: Record<string, string | null | undefined>;
}

export function Footer({
  phone = STUDIO_CONTACT.phone,
  email = STUDIO_CONTACT.email,
  socialLinks = { instagram: "https://instagram.com/cg.audiovisuel" },
}: FooterProps) {
  const currentYear = new Date().getFullYear();
  const phoneHref = `tel:${phone.replace(/[^\d+]/g, "")}`;

  return (
    <footer className="w-full border-t border-cg-shellstone bg-cg-white px-6 pt-14 pb-8 text-cg-ink">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-10 md:flex-row">
        {/* Logo seul, épuré comme Zénith Production */}
        <Link
          href="/"
          className="group inline-flex items-center gap-3.5"
          aria-label="CG Audiovisuel — Accueil"
        >
          <span className="inline-flex h-12 w-16 items-center justify-center bg-cg-black font-serif text-2xl font-bold tracking-tight text-cg-white transition-colors duration-200 group-hover:bg-cg-royale">
            CG©
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-lg font-semibold tracking-[0.24em] text-cg-black uppercase transition-colors duration-200 group-hover:text-cg-royale sm:text-xl">
              Audiovisuel
            </span>
            <span className="mt-1.5 text-[10px] font-medium tracking-[0.28em] text-cg-muted uppercase">
              Photographie &amp; Vidéo
            </span>
          </span>
        </Link>

        {/* Mes réseaux + Téléphone + Email */}
        <div className="flex flex-col items-center gap-4 md:items-end">
          <SocialLinks links={socialLinks} />

          <div className="flex flex-col items-center gap-1.5 text-center md:items-end md:text-right">
            {phone && (
              <a
                href={phoneHref}
                className="inline-flex items-center gap-2.5 text-lg font-semibold tracking-wider text-cg-black tabular-nums transition-colors hover:text-cg-royale sm:text-xl"
              >
                <Phone className="h-4 w-4 shrink-0 text-cg-royale" />
                <span>{phone}</span>
              </a>
            )}
            {email && (
              <a
                href={`mailto:${email}`}
                className="inline-flex items-center gap-2 text-xs font-medium text-cg-muted transition-colors hover:text-cg-royale sm:text-sm"
              >
                <Mail className="h-3.5 w-3.5 shrink-0 text-cg-royale/80" />
                <span>{email}</span>
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Barre inférieure */}
      <div className="mx-auto mt-12 flex max-w-7xl flex-col items-center justify-between gap-4 border-t border-cg-shellstone/80 pt-6 text-[10px] font-semibold tracking-[0.18em] text-cg-muted uppercase md:flex-row">
        <Link
          href="/admin/login"
          className="cursor-default tabular-nums transition-colors outline-none hover:text-cg-ink"
        >
          © {currentYear} {STUDIO_CONTACT.name} — Tous droits réservés
        </Link>

        <div className="flex flex-wrap items-center justify-center gap-6">
          <Link
            href="/contact"
            className="transition-colors hover:text-cg-royale"
          >
            Nous contacter
          </Link>
          <Link
            href="/mentions-legales"
            className="transition-colors hover:text-cg-royale"
          >
            Mentions légales
          </Link>
        </div>
      </div>
    </footer>
  );
}
