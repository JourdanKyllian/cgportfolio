"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { getMediaUrl } from "@/lib/storage";
import {
  getErrorByCode,
  getErrorByHttpStatus,
  isValidEmailFormat,
} from "@/lib/errors";
import { FormErrorSlot } from "@/components/ui/FormErrorSlot";
import { Logo } from "@/components/Logo";

const COOLDOWN_STEPS_SECONDS = [1, 3, 5, 10, 15, 30];

/**
 * Page de connexion d'administration — calquée sur Zénith Production.
 * Authentification Supabase stricte (Email / Mot de passe), zéro bypass.
 * Erreurs inline à hauteur réservée (zéro décalage de mise en page).
 */
export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(() =>
    Boolean(isSupabaseConfigured() && supabase)
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  // Erreurs ciblées (slots de hauteur fixe = zéro saut HTML)
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!isSupabaseConfigured() || !supabase) {
      return;
    }

    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (!active) return;
        if (session?.access_token) {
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
      })
      .catch(() => {
        if (active) setIsCheckingSession(false);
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

    setEmailError(null);
    setPasswordError(null);
    setFormError(null);
    setSuccessMessage(null);

    const trimmedEmail = email.trim();
    let hasFieldError = false;

    if (!trimmedEmail) {
      setEmailError(getErrorByCode("AUTH_EMAIL_REQUIRED"));
      hasFieldError = true;
    } else if (!isValidEmailFormat(trimmedEmail)) {
      setEmailError(getErrorByCode("AUTH_EMAIL_INVALID"));
      hasFieldError = true;
    }

    if (!password) {
      setPasswordError(getErrorByCode("AUTH_PASSWORD_REQUIRED"));
      hasFieldError = true;
    }

    if (hasFieldError) {
      return;
    }

    if (!isSupabaseConfigured() || !supabase) {
      setFormError(getErrorByCode("AUTH_NOT_CONFIGURED"));
      return;
    }

    setIsLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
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
        setFormError(getErrorByCode("AUTH_INVALID_CREDENTIALS"));
        setIsLoading(false);
        return;
      }

      const sessionRes = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ access_token: data.session.access_token }),
      });

      if (!sessionRes.ok) {
        await supabase.auth.signOut();
        setFormError(
          sessionRes.status === 403
            ? getErrorByCode("AUTH_ACCOUNT_DISABLED")
            : getErrorByHttpStatus(sessionRes.status)
        );
        setIsLoading(false);
        return;
      }

      router.push("/admin/dashboard");
    } catch {
      setFormError(getErrorByCode("NETWORK_ERROR"));
      setIsLoading(false);
    }
  };

  const handleResetPassword = async () => {
    setEmailError(null);
    setPasswordError(null);
    setFormError(null);
    setSuccessMessage(null);

    if (!isSupabaseConfigured() || !supabase) {
      setFormError(getErrorByCode("AUTH_NOT_CONFIGURED"));
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError(getErrorByCode("AUTH_EMAIL_REQUIRED"));
      return;
    }
    if (!isValidEmailFormat(trimmedEmail)) {
      setEmailError(getErrorByCode("AUTH_EMAIL_INVALID"));
      return;
    }

    setIsResetting(true);
    try {
      const redirectTo = `${window.location.origin}/admin/login`;
      const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo,
      });
      if (error) {
        setFormError(getErrorByCode("AUTH_RESET_FAILED"));
        return;
      }
      setSuccessMessage(
        "Si ce compte existe, un e-mail de réinitialisation vient d'être envoyé."
      );
    } catch {
      setFormError(getErrorByCode("NETWORK_ERROR"));
    } finally {
      setIsResetting(false);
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
      {/* Panneau gauche : Image éditoriale */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-cg-royale p-12 text-cg-white lg:col-span-6 lg:flex">
        <img
          src={getMediaUrl("/images/hero-poster.jpg")}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-35 grayscale"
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
            Renseignez vos identifiants pour gérer vos contenus.
          </p>

          <form onSubmit={handleLogin} noValidate className="mt-5 space-y-2.5">
            {/* Email */}
            <div>
              <label
                htmlFor="admin-email"
                className="block text-[11px] font-semibold tracking-[0.14em] text-cg-ink uppercase"
              >
                Adresse e-mail
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-cg-muted" />
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  placeholder="E-mail"
                  aria-invalid={Boolean(emailError)}
                  aria-describedby="admin-email-error"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailError) setEmailError(null);
                    if (formError) setFormError(null);
                  }}
                  className={`h-11 w-full border pr-4 pl-10 text-sm text-cg-ink placeholder:text-cg-muted/70 focus:bg-cg-white focus:outline-none ${
                    emailError
                      ? "border-red-500 bg-red-50/40 focus:border-red-600"
                      : "border-cg-shellstone bg-cg-swan/40 focus:border-cg-royale"
                  }`}
                />
              </div>
              <FormErrorSlot
                id="admin-email-error"
                message={emailError}
                className="mt-1"
              />
            </div>

            {/* Mot de passe */}
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="admin-password"
                  className="block text-[11px] font-semibold tracking-[0.14em] text-cg-ink uppercase"
                >
                  Mot de passe
                </label>
                <button
                  type="button"
                  disabled={isResetting}
                  onClick={() => void handleResetPassword()}
                  className="cursor-pointer text-[11px] font-medium text-cg-royale hover:underline disabled:opacity-50"
                >
                  {isResetting ? "Envoi…" : "Mot de passe oublié ?"}
                </button>
              </div>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-cg-muted" />
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Mot de passe"
                  aria-invalid={Boolean(passwordError)}
                  aria-describedby="admin-password-error"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (passwordError) setPasswordError(null);
                    if (formError) setFormError(null);
                  }}
                  className={`h-11 w-full border pr-10 pl-10 text-sm text-cg-ink placeholder:text-cg-muted/70 focus:bg-cg-white focus:outline-none ${
                    passwordError
                      ? "border-red-500 bg-red-50/40 focus:border-red-600"
                      : "border-cg-shellstone bg-cg-swan/40 focus:border-cg-royale"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? "Masquer" : "Afficher"}
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-cg-muted hover:text-cg-black"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <FormErrorSlot
                id="admin-password-error"
                message={passwordError}
                className="mt-1"
              />
            </div>

            {/* Zone de retour global réservée (zéro saut de page) */}
            <div className="flex min-h-[2.25rem] items-center">
              {successMessage ? (
                <p
                  role="status"
                  className="text-xs leading-snug font-medium text-emerald-800"
                >
                  {successMessage}
                </p>
              ) : (
                <FormErrorSlot id="admin-form-error" message={formError} />
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading || cooldownSeconds > 0}
              className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 bg-cg-royale px-6 text-xs font-semibold tracking-[0.14em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire disabled:opacity-60"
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
