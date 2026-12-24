import { AVAILABLE_SOCIALS } from "@/components/admin/DynamicSocialLinks";

interface SocialLinksProps {
  readonly links?: Record<string, string | null | undefined>;
}

export function SocialLinks({ links = {} }: SocialLinksProps) {
  const activeEntries = AVAILABLE_SOCIALS.map((def) => ({
    def,
    url: (links[def.id] ?? "").trim(),
  })).filter((entry) => Boolean(entry.url));

  if (activeEntries.length === 0) return null;

  return (
    <div className="flex flex-col items-center gap-2.5 md:items-end">
      <p className="text-[10px] font-semibold tracking-[0.22em] text-cg-muted uppercase">
        Mes réseaux
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2.5 md:justify-end">
        {activeEntries.map(({ def, url }) => {
          const Icon = def.icon;
          return (
            <a
              key={def.id}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={def.label}
              title={def.label}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-cg-shellstone bg-cg-swan/40 text-cg-ink transition-colors duration-200 hover:border-cg-royale hover:bg-cg-royale hover:text-cg-white"
            >
              <Icon className="h-4 w-4" />
            </a>
          );
        })}
      </div>
    </div>
  );
}
