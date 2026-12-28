"use client";

import { useEffect, useState } from "react";
import {
  Eye,
  EyeOff,
  Image as ImageIcon,
  Link2,
  Lock,
  Save,
  ShieldCheck,
} from "lucide-react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { PhotoDropzone } from "@/components/admin/PhotoDropzone";
import { purgeCache } from "@/app/actions/revalidate";
import { DynamicSocialLinks } from "@/components/admin/DynamicSocialLinks";
import { DEFAULT_SITE_SETTINGS } from "@/lib/data/editorial";

type ConfigTab = "hero" | "contact" | "privacy";

function isVideoMedia(url: string, forcedKind?: "image" | "video" | null): boolean {
  if (forcedKind === "video") return true;
  if (forcedKind === "image") return false;
  return /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(url.trim());
}

export default function AdminConfigurationPage() {
  const [activeTab, setActiveTab] = useState<ConfigTab>("hero");

  // Arrière-plan d'accueil unique (photo ou vidéo auto-détectée)
  const [heroMediaUrl, setHeroMediaUrl] = useState<string>(
    DEFAULT_SITE_SETTINGS.hero_image_url
  );
  const [heroMediaKind, setHeroMediaKind] = useState<"image" | "video" | null>(
    null
  );
  const [isUploadingHero, setIsUploadingHero] = useState(false);

  // Liens & Contact
  const [contactEmail, setContactEmail] = useState(
    DEFAULT_SITE_SETTINGS.contact_email
  );
  const [phone, setPhone] = useState(DEFAULT_SITE_SETTINGS.phone);
  const [locationLabel, setLocationLabel] = useState(
    DEFAULT_SITE_SETTINGS.location_label
  );
  const [socialLinks, setSocialLinks] = useState<Record<string, string>>(
    DEFAULT_SITE_SETTINGS.social_links
  );

  // Confidentialité
  const [authEmail, setAuthEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!isSupabaseConfigured() || !supabase) return;

      const { data: authData } = await supabase.auth.getUser();
      if (authData.user?.email) setAuthEmail(authData.user.email);

      const { data } = await supabase
        .from("site_settings")
        .select("*")
        .limit(1)
        .maybeSingle();

      if (data) {
        if (data.hero_media_type === "video" && data.hero_media_url) {
          setHeroMediaUrl(data.hero_media_url);
          setHeroMediaKind("video");
        } else if (data.hero_media_url) {
          setHeroMediaUrl(data.hero_media_url);
          setHeroMediaKind("image");
        }
        setContactEmail(data.contact_email || "");
        setPhone(data.phone || "");
        setLocationLabel(data.location_label || "");
        if (data.social_links && typeof data.social_links === "object") {
          setSocialLinks(data.social_links as Record<string, string>);
        }
      }
    };
    void load();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!isSupabaseConfigured() || !supabase) {
      setFeedback({
        text: "Modifications enregistrées en aperçu local.",
        type: "success",
      });
      return;
    }

    const { data: authData } = await supabase.auth.getUser();
    const userId = authData.user?.id;
    if (!userId) return;

    setIsSaving(true);
    const heroIsVideo = isVideoMedia(heroMediaUrl, heroMediaKind);

    const { error } = await supabase.from("site_settings").upsert({
      user_id: userId,
      hero_media_type: heroIsVideo ? "video" : "image",
      hero_media_url: heroMediaUrl.trim(),
      contact_email: contactEmail.trim(),
      phone: phone.trim(),
      location_label: locationLabel.trim(),
      social_links: socialLinks,
      updated_at: new Date().toISOString(),
    });

    await purgeCache();
    setIsSaving(false);
    setFeedback(
      error
        ? { text: `Erreur : ${error.message}`, type: "error" }
        : { text: "Configuration enregistrée.", type: "success" }
    );
  };

  const handleSavePrivacy = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (newPassword && newPassword !== confirmPassword) {
      setFeedback({
        text: "Les deux mots de passe ne correspondent pas.",
        type: "error",
      });
      return;
    }

    if (!isSupabaseConfigured() || !supabase) {
      setFeedback({
        text: "Paramètres de confidentialité validés (mode aperçu).",
        type: "success",
      });
      setNewPassword("");
      setConfirmPassword("");
      return;
    }

    setIsSaving(true);
    const updates: { email?: string; password?: string } = {};
    if (authEmail.trim()) updates.email = authEmail.trim();
    if (newPassword.trim()) updates.password = newPassword.trim();

    const { error } = await supabase.auth.updateUser(updates);
    setIsSaving(false);

    if (error) {
      setFeedback({ text: error.message, type: "error" });
    } else {
      setNewPassword("");
      setConfirmPassword("");
      setFeedback({
        text: "Identifiants mis à jour avec succès.",
        type: "success",
      });
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 lg:-m-10 lg:flex lg:h-screen lg:max-w-none lg:flex-col lg:overflow-hidden lg:p-6">
      {/* En-tête + Navigation interne (3 onglets pour éviter le scroll) */}
      <div className="flex shrink-0 flex-col justify-between gap-3 border-b border-cg-shellstone pb-3 lg:flex-row lg:items-end">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-cg-royale uppercase">
            Paramètres Généraux
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-cg-black sm:text-3xl">
            Configuration du Studio
          </h1>
        </div>

        <div
          role="tablist"
          aria-label="Sections de configuration"
          className="inline-flex flex-wrap border border-cg-shellstone bg-cg-white p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "hero"}
            onClick={() => {
              setActiveTab("hero");
              setFeedback(null);
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold tracking-[0.08em] uppercase transition-colors ${
              activeTab === "hero"
                ? "bg-cg-royale text-cg-white"
                : "text-cg-muted hover:text-cg-black"
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            Arrière-plan d&apos;accueil
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "contact"}
            onClick={() => {
              setActiveTab("contact");
              setFeedback(null);
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold tracking-[0.08em] uppercase transition-colors ${
              activeTab === "contact"
                ? "bg-cg-royale text-cg-white"
                : "text-cg-muted hover:text-cg-black"
            }`}
          >
            <Link2 className="h-3.5 w-3.5" />
            Liens &amp; Contact
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "privacy"}
            onClick={() => {
              setActiveTab("privacy");
              setFeedback(null);
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold tracking-[0.08em] uppercase transition-colors ${
              activeTab === "privacy"
                ? "bg-cg-royale text-cg-white"
                : "text-cg-muted hover:text-cg-black"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Confidentialité
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`border px-4 py-2.5 text-xs font-medium ${
            feedback.type === "error"
              ? "border-red-300 bg-red-50 text-red-800"
              : "border-emerald-300 bg-emerald-50 text-emerald-900"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* ONGLET 1 : ARRIÈRE-PLAN D'ACCUEIL (photo WebP sur Cloudflare R2) */}
      {activeTab === "hero" && (
        <form
          onSubmit={handleSaveSettings}
          className="border border-cg-shellstone bg-cg-white p-6"
        >
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-7">
              <PhotoDropzone
                value={heroMediaUrl || "/images/hero-poster.jpg"}
                onChange={(nextUrl, kind) => {
                  setHeroMediaKind(kind ?? "image");
                  setHeroMediaUrl(nextUrl || "/images/hero-poster.jpg");
                }}
                folder="hero"
                allowHeroMp4
                mediaKind={heroMediaKind}
                aspectClass="aspect-[16/9]"
                previewAlt="Arrière-plan d'accueil"
                resetValue="/images/hero-poster.jpg"
                resetLabel="Image par défaut"
                onBeforeReset={async () => {
                  if (!supabase) return;
                  const {
                    data: { session },
                  } = await supabase.auth.getSession();
                  await fetch("/api/admin/r2-upload", {
                    method: "DELETE",
                    headers: {
                      "Content-Type": "application/json",
                      ...(session?.access_token
                        ? { Authorization: `Bearer ${session.access_token}` }
                        : {}),
                    },
                    body: JSON.stringify({ clearHero: true }),
                  });
                }}
                onUploadingChange={setIsUploadingHero}
                onError={(msg) => {
                  if (msg) setFeedback({ text: msg, type: "error" });
                }}
              />
            </div>

            <div className="space-y-4 lg:col-span-5">
              <div>
                <h2 className="text-sm font-semibold tracking-[0.12em] text-cg-black uppercase">
                  Arrière-plan d&apos;accueil
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-cg-muted">
                  Déposez une <strong>photo</strong> (convertie en WebP) ou une{" "}
                  <strong>vidéo MP4</strong> (25 Mo max), ou cliquez sur{" "}
                  <strong>Parcourir</strong> depuis votre PC ou téléphone.
                </p>
                <p className="mt-2 text-[11px] text-cg-muted">
                  Un seul fichier est conservé dans <code>hero/</code> sur R2 :
                  chaque nouvel import ou retour à l&apos;image par défaut{" "}
                  <strong>supprime automatiquement l&apos;ancien</strong>{" "}
                  (jamais 2 MP4 stockés).
                </p>
              </div>

              <button
                type="submit"
                disabled={isSaving || isUploadingHero}
                className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 bg-cg-royale px-6 text-xs font-semibold tracking-[0.14em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {isSaving
                  ? "Enregistrement…"
                  : isUploadingHero
                    ? "Envoi en cours…"
                    : "Enregistrer l'arrière-plan"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ONGLET 2 : LIENS & CONTACT */}
      {activeTab === "contact" && (
        <form
          onSubmit={handleSaveSettings}
          className="grid gap-6 lg:grid-cols-12 lg:items-start"
        >
          <div className="space-y-4 border border-cg-shellstone bg-cg-white p-6 lg:col-span-5">
            <h2 className="text-xs font-semibold tracking-[0.16em] text-cg-royale uppercase">
              Coordonnées publiques
            </h2>
            <div>
              <label className="block text-[10px] font-semibold uppercase text-cg-ink">
                E-mail public
              </label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="mt-1 h-10 w-full border border-cg-shellstone bg-cg-swan/40 px-3 text-sm focus:border-cg-royale focus:bg-cg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase text-cg-ink">
                Téléphone
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 h-10 w-full border border-cg-shellstone bg-cg-swan/40 px-3 text-sm focus:border-cg-royale focus:bg-cg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase text-cg-ink">
                Zone d&apos;intervention
              </label>
              <input
                type="text"
                value={locationLabel}
                onChange={(e) => setLocationLabel(e.target.value)}
                className="mt-1 h-10 w-full border border-cg-shellstone bg-cg-swan/40 px-3 text-sm focus:border-cg-royale focus:bg-cg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-4 border border-cg-shellstone bg-cg-white p-6 lg:col-span-7">
            <div>
              <h2 className="text-xs font-semibold tracking-[0.16em] text-cg-royale uppercase">
                Réseaux sociaux
              </h2>
              <p className="mt-0.5 text-[11px] text-cg-muted">
                Pied de page &amp; liens publics du studio.
              </p>
            </div>

            <DynamicSocialLinks links={socialLinks} onChange={setSocialLinks} />

            <div className="border-t border-cg-shellstone pt-4 text-right">
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex h-10 items-center gap-2 bg-cg-royale px-6 text-xs font-semibold tracking-[0.14em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {isSaving ? "Enregistrement…" : "Enregistrer"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ONGLET 3 : CONFIDENTIALITÉ (Email & Mot de passe) */}
      {activeTab === "privacy" && (
        <form
          onSubmit={handleSavePrivacy}
          className="max-w-xl space-y-5 border border-cg-shellstone bg-cg-white p-6"
        >
          <div>
            <h2 className="flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-cg-royale uppercase">
              <Lock className="h-4 w-4" />
              Identifiants de connexion
            </h2>
            <p className="mt-1 text-xs text-cg-muted">
              Modifiez l&apos;adresse e-mail ou le mot de passe d&apos;accès à
              l&apos;administration.
            </p>
          </div>

          <div>
            <label className="block text-[10px] font-semibold uppercase text-cg-ink">
              E-mail administrateur
            </label>
            <input
              required
              type="email"
              placeholder="E-mail administrateur"
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
              className="mt-1 h-10 w-full border border-cg-shellstone bg-cg-swan/40 px-3 text-sm focus:border-cg-royale focus:bg-cg-white focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[10px] font-semibold uppercase text-cg-ink">
                Nouveau mot de passe
              </label>
              <div className="relative mt-1">
                <input
                  type={showPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-10 w-full border border-cg-shellstone bg-cg-swan/40 pr-9 pl-3 text-sm focus:border-cg-royale focus:bg-cg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-cg-muted hover:text-cg-black"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase text-cg-ink">
                Confirmer le mot de passe
              </label>
              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1 h-10 w-full border border-cg-shellstone bg-cg-swan/40 px-3 text-sm focus:border-cg-royale focus:bg-cg-white focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex h-10 items-center gap-2 bg-cg-royale px-6 text-xs font-semibold tracking-[0.14em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {isSaving ? "Mise à jour…" : "Mettre à jour la confidentialité"}
          </button>
        </form>
      )}
    </div>
  );
}
