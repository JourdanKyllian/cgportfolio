"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { getMediaUrl } from "@/lib/storage";
import { Logo } from "@/components/Logo";

const COOLDOWN_STEPS_SECONDS = [1, 3, 5, 10, 15, 30];

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("studio@cgaudiovisuel.fr");
  const [password, setPassword] = useState("••••••••••••");
  const [showPassword, setShowPassword] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(() =>
    Boolean(isSupabaseConfigured() && supabase)
  );
  const [isLoading, setIsLoading] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!isSupabaseConfigured() || !supabase) {
      return;
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!active) return;
      if (
        session &&
        session.user.id === process.env.NEXT_PUBLIC_PORTFOLIO_USER_ID
      ) {
        void fetch("/api/admin/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ access_token: session.access_token }),
        }).finally(() => {
          if (active) router.replace("/admin/dashboard");
        });
        return;
      }
      setIsCheckingSession(false);
    });

    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setTimeout(() => setCooldownSeconds((p) => p - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldownSeconds]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cooldownSeconds > 0) return;

    // Mode frontend / aperçu : connexion directe vers le dashboard
    if (!isSupabaseConfigured() || !supabase) {
      setIsLoading(true);
      router.push("/admin/dashboard");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data.session) {
        const nextAttempts = failedAttempts + 1;
        const delay =
          COOLDOWN_STEPS_SECONDS[
            Math.min(nextAttempts - 1, COOLDOWN_STEPS_SECONDS.length - 1)
          ];
        setFailedAttempts(nextAttempts);
        setCooldownSeconds(delay);
        setErrorMessage("Identifiants incorrects ou accès refusé.");
        setIsLoading(false);
        return;
      }

      if (
        data.session.user.id !== process.env.NEXT_PUBLIC_PORTFOLIO_USER_ID
      ) {
        await supabase.auth.signOut();
        setErrorMessage("Ce compte n'est pas habilité à administrer ce studio.");
        setIsLoading(false);
        return;
      }

      await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ access_token: data.session.access_token }),
      });

      router.push("/admin/dashboard");
    } catch {
      setErrorMessage("Une erreur est survenue lors de la connexion.");
      setIsLoading(false);
    }
  };

  if (isCheckingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cg-swan text-xs font-semibold tracking-[0.2em] text-cg-muted uppercase">
        Vérification de session…
      </div>
    );
  }

  return (
    <div className="grid min-h-screen bg-cg-swan lg:grid-cols-12">
      {/* Panneau gauche : Visuel éditorial N&B + identité Royale Blue */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-cg-royale p-12 text-cg-white lg:col-span-6 lg:flex">
        <img
          src={getMediaUrl("/images/hero-poster.jpg")}
          alt="Cavalier en concours — CG Audiovisuel"
          className="absolute inset-0 h-full w-full object-cover opacity-30 grayscale contrast-125"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-cg-royale via-cg-royale/65 to-cg-royale/40"
        />

        <div className="relative z-10 flex items-center justify-between">
          <Logo inverted />
          <span className="border border-cg-quicksand/40 px-3 py-1 text-[10px] font-semibold tracking-[0.2em] text-cg-quicksand uppercase">
            Espace Studio
          </span>
        </div>

        <div className="relative z-10 max-w-md">
          <p className="text-[11px] font-semibold tracking-[0.24em] text-cg-quicksand uppercase">
            Administration &amp; Portfolio
          </p>
          <h2 className="mt-3 text-3xl font-semibold leading-tight text-cg-white">
            Pilotez vos reportages, prestations et demandes clients depuis un
            espace épuré.
          </h2>
          <p className="mt-4 text-xs leading-relaxed text-cg-white/75">
            Gestion éditoriale des galeries photo/vidéo, suivi des réservations
            et configuration du studio.
          </p>
        </div>
      </div>

      {/* Panneau droit : Formulaire de connexion */}
      <div className="flex flex-col justify-between px-6 py-10 sm:px-12 lg:col-span-6">
        <div className="flex items-center justify-between lg:justify-end">
          <div className="lg:hidden">
            <Logo />
          </div>
          <Link
            href="/"
            className="text-xs font-semibold tracking-[0.14em] text-cg-royale uppercase hover:text-cg-sapphire"
          >
            ← Retour au site
          </Link>
        </div>

        <div className="mx-auto my-10 w-full max-w-md border border-cg-shellstone bg-cg-white p-8 sm:p-10">
          <p className="text-[10px] font-semibold tracking-[0.22em] text-cg-royale uppercase">
            Connexion Studio
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-cg-black">
            Accéder à l&apos;administration
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-cg-muted">
            {isSupabaseConfigured()
              ? "Renseignez vos identifiants pour gérer vos contenus."
              : "Mode aperçu frontend actif : cliquez sur « Se connecter » pour accéder directement au dashboard."}
          </p>

          {errorMessage && (
            <div className="mt-5 border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-800">
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-[11px] font-semibold tracking-[0.14em] text-cg-ink uppercase"
              >
                Adresse e-mail
              </label>
              <div className="relative mt-2">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-cg-muted" />
                <input
                  id="admin-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 w-full border border-cg-shellstone bg-cg-swan/40 pr-4 pl-10 text-sm text-cg-ink focus:border-cg-royale focus:bg-cg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-[11px] font-semibold tracking-[0.14em] text-cg-ink uppercase"
              >
                Mot de passe
              </label>
              <div className="relative mt-2">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-cg-muted" />
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11 w-full border border-cg-shellstone bg-cg-swan/40 pr-10 pl-10 text-sm text-cg-ink focus:border-cg-royale focus:bg-cg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? "Masquer" : "Afficher"}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-cg-muted hover:text-cg-black"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || cooldownSeconds > 0}
              className="inline-flex h-11 w-full items-center justify-center gap-2 bg-cg-royale px-6 text-xs font-semibold tracking-[0.14em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire disabled:opacity-60"
            >
              {cooldownSeconds > 0
                ? `Patienter ${cooldownSeconds}s`
                : isLoading
                  ? "Connexion…"
                  : "Se connecter"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        <p className="text-center text-[11px] text-cg-muted lg:text-right">
          CG Audiovisuel — Interface d&apos;administration
        </p>
      </div>
    </div>
  );
}
