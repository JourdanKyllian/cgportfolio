"use client";

import { ERROR_MESSAGES } from "@/lib/errors";

export default function GlobalError({
  reset,
}: {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}) {
  return (
    <html lang="fr">
      <body className="flex min-h-screen flex-col items-center justify-center bg-[#F5F3EE] px-6 py-20 text-center font-sans text-[#1A1917]">
        <p className="text-[11px] font-semibold tracking-[0.26em] text-red-700 uppercase">
          Erreur 503
        </p>
        <h1 className="mt-3 text-3xl font-semibold text-black">
          Service momentanément indisponible
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-[#59544E]">
          {ERROR_MESSAGES.HTTP_503}
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-8 inline-flex h-11 cursor-pointer items-center bg-[#0F234D] px-6 text-xs font-semibold tracking-[0.14em] text-white uppercase transition-colors hover:bg-black"
        >
          Recharger la page
        </button>
      </body>
    </html>
  );
}
