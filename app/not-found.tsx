import Link from "next/link";
import { ERROR_MESSAGES } from "@/lib/errors";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-[75vh] flex-col items-center justify-center bg-cg-swan px-6 py-20 text-center">
      <p className="text-[11px] font-semibold tracking-[0.26em] text-cg-sapphire uppercase">
        Erreur 404
      </p>
      <h1 className="mt-3 text-3xl font-semibold text-cg-black sm:text-4xl">
        Page introuvable
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-cg-muted">
        {ERROR_MESSAGES.HTTP_404}
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex h-11 items-center bg-cg-royale px-6 text-xs font-semibold tracking-[0.14em] text-cg-white uppercase transition-colors hover:bg-cg-black"
        >
          Retour à l&apos;accueil
        </Link>
        <Link
          href="/galeries"
          className="inline-flex h-11 items-center border border-cg-shellstone bg-cg-white px-6 text-xs font-semibold tracking-[0.14em] text-cg-ink uppercase transition-colors hover:border-cg-royale hover:text-cg-royale"
        >
          Voir le portfolio
        </Link>
      </div>
    </main>
  );
}
