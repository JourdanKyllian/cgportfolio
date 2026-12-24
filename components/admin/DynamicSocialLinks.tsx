"use client";

import { useState, type ComponentType } from "react";
import { Globe, Plus, Trash2 } from "lucide-react";

type IconComponent = ComponentType<{ className?: string }>;

function InstagramSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function YoutubeSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
      <path d="m10 15 5-3-5-3v6Z" />
    </svg>
  );
}

function FacebookSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

function LinkedinSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

function TiktokSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
    </svg>
  );
}

export interface SocialNetworkDef {
  readonly id: string;
  readonly label: string;
  readonly placeholder: string;
  readonly icon: IconComponent;
}

export const AVAILABLE_SOCIALS: readonly SocialNetworkDef[] = [
  {
    id: "instagram",
    label: "Instagram",
    placeholder: "https://www.instagram.com/cg.audiovisuel/",
    icon: InstagramSvg,
  },
  {
    id: "youtube",
    label: "YouTube",
    placeholder: "https://www.youtube.com/@cgaudiovisuel",
    icon: YoutubeSvg,
  },
  {
    id: "facebook",
    label: "Facebook",
    placeholder: "https://www.facebook.com/cgaudiovisuel",
    icon: FacebookSvg,
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    placeholder: "https://www.linkedin.com/in/...",
    icon: LinkedinSvg,
  },
  {
    id: "tiktok",
    label: "TikTok",
    placeholder: "https://www.tiktok.com/@cg.audiovisuel",
    icon: TiktokSvg,
  },
  {
    id: "website",
    label: "Autre lien",
    placeholder: "https://...",
    icon: Globe,
  },
];

interface DynamicSocialLinksProps {
  readonly links: Record<string, string>;
  readonly onChange: (next: Record<string, string>) => void;
}

export function DynamicSocialLinks({
  links,
  onChange,
}: DynamicSocialLinksProps) {
  const [pickerOpen, setPickerOpen] = useState(false);

  const activeIds = Object.keys(links);
  const remainingNetworks = AVAILABLE_SOCIALS.filter(
    (net) => !activeIds.includes(net.id)
  );

  const handleAddNetwork = (id: string) => {
    onChange({ ...links, [id]: "" });
    setPickerOpen(false);
  };

  const handleRemoveNetwork = (id: string) => {
    const next = { ...links };
    delete next[id];
    onChange(next);
  };

  const handleUpdateUrl = (id: string, val: string) => {
    onChange({ ...links, [id]: val });
  };

  return (
    <div className="space-y-3">
      {activeIds.length === 0 ? (
        <p className="border border-dashed border-cg-shellstone bg-cg-swan/40 py-5 text-center text-xs text-cg-muted">
          Aucun réseau social configuré. Cliquez ci-dessous pour en lier un.
        </p>
      ) : (
        <div className="space-y-2.5">
          {activeIds.map((id) => {
            const def =
              AVAILABLE_SOCIALS.find((n) => n.id === id) ??
              AVAILABLE_SOCIALS[AVAILABLE_SOCIALS.length - 1];
            const Icon = def.icon;
            return (
              <div key={id} className="flex items-center gap-2.5">
                <span
                  title={def.label}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center border border-cg-shellstone bg-cg-swan text-cg-royale"
                >
                  <Icon className="h-4 w-4" />
                </span>

                <input
                  type="url"
                  value={links[id] ?? ""}
                  onChange={(e) => handleUpdateUrl(id, e.target.value)}
                  placeholder={def.placeholder}
                  aria-label={`Lien ${def.label}`}
                  className="h-10 flex-1 border border-cg-shellstone bg-cg-white px-3.5 text-sm text-cg-ink placeholder:text-cg-muted/60 focus:border-cg-royale focus:outline-none"
                />

                <button
                  type="button"
                  onClick={() => handleRemoveNetwork(id)}
                  title={`Retirer ${def.label}`}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center border border-cg-shellstone bg-cg-white text-cg-muted transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {remainingNetworks.length > 0 && (
        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={() => setPickerOpen((p) => !p)}
            className="flex h-10 w-full items-center justify-center gap-2 border border-dashed border-cg-royale/50 bg-cg-swan/40 text-xs font-semibold tracking-[0.14em] text-cg-royale uppercase transition-colors hover:border-cg-royale hover:bg-cg-royale hover:text-cg-white"
          >
            <Plus className="h-4 w-4" />
            Lier un réseau
          </button>

          {pickerOpen && (
            <div className="flex flex-wrap gap-2 border border-cg-shellstone bg-cg-swan/60 p-3">
              {remainingNetworks.map((net) => {
                const Icon = net.icon;
                return (
                  <button
                    key={net.id}
                    type="button"
                    onClick={() => handleAddNetwork(net.id)}
                    className="inline-flex items-center gap-2 border border-cg-shellstone bg-cg-white px-3 py-1.5 text-xs font-medium text-cg-ink transition-colors hover:border-cg-royale hover:text-cg-royale"
                  >
                    <Icon className="h-3.5 w-3.5 text-cg-royale" />
                    {net.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
