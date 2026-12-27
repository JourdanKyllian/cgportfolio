/**
 * Assainit un fragment HTML éditorial avant rendu (`dangerouslySetInnerHTML`)
 * afin de bloquer les vecteurs XSS (`<script>`, `<iframe>`, `on*`, `javascript:`, etc.).
 * Sans dépendance externe : fonctionne sur Node.js, navigateur et Cloudflare Workers.
 */

const BLOCKED_TAGS_WITH_CONTENT =
  /<\s*(script|style|iframe|object|embed|svg|math|form|input|textarea|button|select|meta|link|base)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi;

const BLOCKED_SELF_CLOSING_TAGS =
  /<\s*(script|style|iframe|object|embed|svg|math|form|input|textarea|button|select|meta|link|base)\b[^>]*\/?>/gi;

const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "strike",
  "ul",
  "ol",
  "li",
  "h1",
  "h2",
  "h3",
  "h4",
  "blockquote",
  "div",
  "span",
  "a",
  "hr",
]);

function isSafeUrl(url: string): boolean {
  const cleaned = url.replace(/[\u0000-\u0020]+/g, "").toLowerCase();
  if (!cleaned) return false;
  return (
    cleaned.startsWith("https://") ||
    cleaned.startsWith("http://") ||
    cleaned.startsWith("mailto:") ||
    cleaned.startsWith("tel:") ||
    cleaned.startsWith("/") ||
    cleaned.startsWith("#")
  );
}

export function sanitizeHtml(raw: string | null | undefined): string {
  if (!raw) return "";

  let clean = raw
    // Supprime commentaires HTML et balises dangereuses avec contenu
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(BLOCKED_TAGS_WITH_CONTENT, "")
    .replace(BLOCKED_SELF_CLOSING_TAGS, "");

  // Filtre strictement les balises et leurs attributs
  clean = clean.replace(/<\/?([a-zA-Z0-9-]+)([^>]*)>/g, (match, rawTag: string, rawAttrs: string) => {
    const tag = rawTag.toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) return "";
    if (match.startsWith("</")) return `</${tag}>`;
    if (tag === "br" || tag === "hr") return `<${tag} />`;

    const safeAttrs: string[] = [];

    if (tag === "a") {
      const hrefMatch = rawAttrs.match(/href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      const href = hrefMatch?.[1] ?? hrefMatch?.[2] ?? hrefMatch?.[3] ?? "";
      if (isSafeUrl(href)) {
        safeAttrs.push(`href="${href.replace(/"/g, "&quot;")}"`);
        safeAttrs.push('rel="noopener noreferrer nofollow"');
        safeAttrs.push('target="_blank"');
      }
    }

    return safeAttrs.length > 0 ? `<${tag} ${safeAttrs.join(" ")}>` : `<${tag}>`;
  });

  return clean;
}
