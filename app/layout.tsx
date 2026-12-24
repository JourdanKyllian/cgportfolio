import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import { PublicShell } from "@/components/PublicShell";
import { getPublicSiteSettings } from "@/lib/services/portfolio";
import "./globals.css";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-montserrat",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "CG Audiovisuel — Photographie & Vidéo Équestre",
    template: "%s | CG Audiovisuel",
  },
  description:
    "Studio de photographie et vidéo dédié à l'univers équestre : reportages concours CSO et dressage, élevages, haras et portraits équins.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getPublicSiteSettings();

  return (
    <html lang="fr" className={montserrat.variable}>
      <body className="flex min-h-screen flex-col bg-cg-swan font-sans text-cg-ink">
        <PublicShell
          footerSettings={{
            phone: settings.phone,
            email: settings.contact_email,
            socialLinks: settings.social_links,
          }}
        >
          {children}
        </PublicShell>
      </body>
    </html>
  );
}
