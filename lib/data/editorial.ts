import type {
  Discipline,
  PartnerItem,
  Project,
  ServiceItem,
  SiteSettings,
} from "@/types";

export const STUDIO_CONTACT = {
  name: "CG Audiovisuel",
  email: "",
  phone: "",
  location: "",
} as const;

export const TIME_SLOTS: readonly string[] = [
  "09:00 — 10:30",
  "11:00 — 12:30",
  "14:30 — 16:00",
  "16:30 — 18:00",
] as const;

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  hero_mode: "image",
  hero_image_url: "",
  hero_video_url: "",
  contact_email: "",
  phone: "",
  location_label: "",
  social_links: {},
};

export const DEFAULT_DISCIPLINES: Discipline[] = [];
export const DEFAULT_SERVICES: ServiceItem[] = [];
export const DEFAULT_PROJECTS: Project[] = [];
export const DEFAULT_PARTNERS: PartnerItem[] = [];
