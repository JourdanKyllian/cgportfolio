import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { DEFAULT_SITE_SETTINGS } from "@/lib/data/editorial";
import type {
  Discipline,
  PartnerItem,
  Project,
  ServiceItem,
  SiteSettings,
} from "@/types";

export async function getPublicDisciplines(): Promise<Discipline[]> {
  if (!isSupabaseConfigured() || !supabase) {
    return [];
  }

  try {
    const { data, error } = await supabase
      .from("categories")
      .select("id, user_id, name, slug, display_order, created_at")
      .order("display_order", { ascending: true })
      .order("name", { ascending: true });

    if (error || !data) return [];
    return data as Discipline[];
  } catch {
    return [];
  }
}

export async function getPublicProjects(): Promise<Project[]> {
  if (!isSupabaseConfigured() || !supabase) {
    return [];
  }

  try {
    const { data, error } = await supabase
      .from("projects")
      .select(
        "*, discipline:category_id(id, name, slug), project_sections(id, title, description, youtube_url, display_order, project_media(id, media_type, storage_path, public_url, caption, alt_text, display_order))"
      )
      .eq("is_published", true)
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error || !data) return [];
    return data as unknown as Project[];
  } catch {
    return [];
  }
}

export async function getPublicProjectBySlug(slug: string): Promise<Project | null> {
  if (!isSupabaseConfigured() || !supabase) {
    return null;
  }

  try {
    const { data, error } = await supabase
      .from("projects")
      .select(
        "*, discipline:category_id(id, name, slug), project_sections(id, title, description, youtube_url, display_order, project_media(id, media_type, storage_path, public_url, caption, alt_text, display_order))"
      )
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();

    if (error || !data) return null;
    return data as unknown as Project;
  } catch {
    return null;
  }
}

export async function getPublicServices(): Promise<ServiceItem[]> {
  return [];
}

export async function getPublicPartners(): Promise<PartnerItem[]> {
  if (!isSupabaseConfigured() || !supabase) {
    return [];
  }

  try {
    const { data, error } = await supabase
      .from("partners")
      .select("*")
      .eq("is_visible", true)
      .order("display_order", { ascending: true });

    if (error || !data) return [];
    return data.map((row) => {
      const links =
        row.links && typeof row.links === "object"
          ? (row.links as Record<string, string>)
          : {};
      return {
        ...row,
        links,
        website_url: links.website ?? "",
      } as PartnerItem;
    });
  } catch {
    return [];
  }
}

export async function getPublicSiteSettings(): Promise<SiteSettings> {
  if (!isSupabaseConfigured() || !supabase) {
    return DEFAULT_SITE_SETTINGS;
  }

  try {
    const { data, error } = await supabase
      .from("site_settings")
      .select("*")
      .limit(1)
      .maybeSingle();

    if (error || !data) return DEFAULT_SITE_SETTINGS;
    return { ...DEFAULT_SITE_SETTINGS, ...(data as Partial<SiteSettings>) };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}
