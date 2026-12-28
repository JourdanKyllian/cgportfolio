"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/Logo";

interface NavItem {
  readonly label: string;
  readonly href: string;
}

const NAV_ITEMS: readonly NavItem[] = [
  { label: "Accueil", href: "/" },
  { label: "Portfolio", href: "/galeries" },
  { label: "Prestations", href: "/prestations" },
  { label: "À propos", href: "/a-propos" },
];

export function Header() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isTransparent = isHome && !scrolled && !mobileOpen;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        isTransparent
          ? "border-b border-cg-white/15 bg-transparent text-cg-white"
          : "border-b border-cg-shellstone bg-cg-swan/95 text-cg-black backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-10 2xl:max-w-[1520px] 2xl:px-12">
        <Logo inverted={isTransparent} />

        <nav
          aria-label="Navigation principale"
          className="hidden items-center gap-8 lg:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-xs font-medium tracking-[0.14em] uppercase transition-colors duration-200 ${
                  isTransparent
                    ? isActive
                      ? "text-cg-white"
                      : "text-cg-white/80 hover:text-cg-white"
                    : isActive
                      ? "text-cg-royale"
                      : "text-cg-ink/80 hover:text-cg-sapphire"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center lg:flex">
          <Link
            href="/contact"
            className="inline-flex h-11 items-center justify-center bg-cg-royale px-6 text-xs font-semibold tracking-[0.14em] text-cg-white uppercase transition-colors duration-200 hover:bg-cg-sapphire focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cg-sapphire"
          >
            Réserver / Contact
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
          aria-label={mobileOpen ? "Fermer le menu" : "Ouvrir le menu"}
          className={`inline-flex h-11 w-11 items-center justify-center transition-colors lg:hidden ${
            isTransparent
              ? "text-cg-white hover:bg-cg-white/10"
              : "text-cg-black hover:bg-cg-shellstone/40"
          }`}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div
          id="mobile-navigation"
          className="border-t border-cg-shellstone bg-cg-swan px-5 py-6 text-cg-black lg:hidden"
        >
          <nav aria-label="Navigation mobile" className="flex flex-col gap-4">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="py-2 text-sm font-medium tracking-[0.12em] text-cg-ink uppercase transition-colors hover:text-cg-sapphire"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/contact"
              onClick={() => setMobileOpen(false)}
              className="mt-2 inline-flex h-12 items-center justify-center bg-cg-royale px-6 text-xs font-semibold tracking-[0.14em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire"
            >
              Réserver / Contact
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
