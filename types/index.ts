export interface Discipline {
  id: number;
  user_id: string;
  name: string;
  slug: string;
  display_order: number;
  created_at: string;
  projects?: { id: number }[];
}

export interface ProjectMedia {
  id: number;
  project_id?: number;
  section_id?: number;
  media_type: "image" | "video";
  storage_path: string;
  public_url: string;
  caption: string;
  alt_text: string;
  ordre?: number;
  display_order?: number;
  created_at?: string;
}

export interface ProjectSection {
  id: number;
  project_id?: number;
  title: string;
  description: string;
  youtube_url?: string | null;
  display_order: number;
  created_at?: string;
  project_media?: ProjectMedia[];
}

export interface Project {
  id: number;
  user_id: string;
  discipline_id?: number | null;
  category_id?: number | null;
  title: string;
  slug: string;
  location: string;
  event_date: string;
  summary: string;
  description: string;
  tags?: string;
  social_links?: Record<string, string>;
  cover_url: string;
  is_published: boolean;
  is_featured: boolean;
  display_order: number;
  created_at: string;
  updated_at?: string;
  discipline?: Pick<Discipline, "id" | "name" | "slug"> | null;
  project_media?: ProjectMedia[];
  project_sections?: ProjectSection[];
}

export interface ServiceItem {
  id: number | string;
  user_id?: string;
  slug: string;
  number: string;
  title: string;
  summary: string;
  deliverables: string[];
  formats: string[];
  display_order: number;
  is_active: boolean;
}

export type ContactRequestStatus = "nouveau" | "en_cours" | "planifie" | "archive";

export interface ContactRequest {
  id: number;
  user_id: string;
  ticket_id: string;
  service_slug: string;
  service_label: string;
  preferred_date: string;
  preferred_slot: string;
  client_name: string;
  client_email: string;
  client_phone: string;
  location: string;
  message: string;
  status: ContactRequestStatus;
  created_at: string;
}

export interface PartnerItem {
  id: number;
  user_id?: string;
  name: string;
  logo_url: string;
  website_url: string;
  links?: Record<string, string>;
  display_order: number;
  is_visible: boolean;
  created_at?: string;
}

export interface SiteSettings {
  user_id?: string;
  hero_media_url?: string;
  hero_media_type?: "image" | "video";
  hero_mode: "image" | "video";
  hero_image_url: string;
  hero_video_url: string;
  contact_email: string;
  phone: string;
  location_label: string;
  social_links: Record<string, string>;
  updated_at?: string;
}

export interface ActivityLog {
  id: number;
  user_id: string;
  actor: string;
  action: string;
  entity_type: string;
  entity_label: string;
  created_at: string;
}
