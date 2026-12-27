"use client";

import Link from "next/link";
import { ERROR_MESSAGES } from "@/lib/errors";

export default function AdminErrorPage({
  reset,
}: {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}) {
  return (
    <div className="mx-auto my-12 max-w-lg border border-cg-shellstone bg-cg-white p-10 text-center">
      <p className="text-[10px] font-semibold tracking-[0.24em] text-red-700 uppercase">
        Erreur administration
      </p>
      <h1 className="mt-2.5 text-2xl font-semibold text-cg-black">
        Impossible d&apos;afficher cette section
      </h1>
      <p className="mt-2.5 text-sm leading-relaxed text-cg-muted">
        {ERROR_MESSAGES.HTTP_500}
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-10 cursor-pointer items-center bg-cg-royale px-5 text-xs font-semibold tracking-[0.12em] text-cg-white uppercase transition-colors hover:bg-cg-black"
        >
          Réessayer
        </button>
        <Link
          href="/admin/dashboard"
          className="inline-flex h-10 items-center border border-cg-shellstone bg-cg-white px-5 text-xs font-semibold tracking-[0.12em] text-cg-ink uppercase transition-colors hover:border-cg-royale hover:text-cg-royale"
        >
          Tableau de bord
        </Link>
      </div>
    </div>
  );
}
