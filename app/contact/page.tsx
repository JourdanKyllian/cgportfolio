import type { Metadata } from "next";
import { ContactBookingClient } from "@/components/ContactBookingClient";
import { TIME_SLOTS } from "@/lib/data/editorial";
import { getPublicSiteSettings } from "@/lib/services/portfolio";
import {
  ALL_ALLOWED_SUBJECTS,
  DEFAULT_CONTACT_SUBJECT,
} from "@/lib/data/prestationsCatalog";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Réservation & Contact",
  description:
    "Contactez le studio CG Audiovisuel pour un devis ou une réservation photo/vidéo.",
};

interface ContactPageProps {
  readonly searchParams: Promise<{
    readonly objet?: string;
    readonly prestation?: string;
    readonly item?: string;
  }>;
}

export default async function ContactPage({ searchParams }: ContactPageProps) {
  const [{ objet, prestation, item }, settings] = await Promise.all([
    searchParams,
    getPublicSiteSettings(),
  ]);

  const matchedSubject =
    (objet && ALL_ALLOWED_SUBJECTS.find((s) => s === objet)) ??
    (prestation &&
      ALL_ALLOWED_SUBJECTS.find((s) =>
        s.toLowerCase().includes(prestation.toLowerCase())
      )) ??
    DEFAULT_CONTACT_SUBJECT;

  return (
    <ContactBookingClient
      timeSlots={TIME_SLOTS}
      studio={{
        name: "CG Audiovisuel",
        email: settings.contact_email,
        phone: settings.phone,
        location: settings.location_label,
        instagram: "@cg.audiovisuel",
      }}
      initialSubject={matchedSubject}
      initialSubjectNote={item ? `Demande concernant le reportage : ${item}` : ""}
    />
  );
}
