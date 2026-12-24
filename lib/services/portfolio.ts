import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import {
  DEFAULT_DISCIPLINES,
  DEFAULT_PARTNERS,
  DEFAULT_PROJECTS,
  DEFAULT_SERVICES,
  DEFAULT_SITE_SETTINGS,
} from "@/lib/data/editorial";
import type {
  Discipline,
  PartnerItem,
  Project,
  ServiceItem,
  SiteSettings,
} from "@/types";

const PORTFOLIO_USER_ID = process.env.NEXT_PUBLIC_PORTFOLIO_USER_ID?.trim();

export async function getPublicDisciplines(): Promise<Discipline[]> {
  if (!isSupabaseConfigured() || !supabase || !PORTFOLIO_USER_ID) {
    return DEFAULT_DISCIPLINES;
  }

  try {
    const { data, error } = await supabase
      .from("disciplines")
      .select("id, user_id, name, slug, display_order, created_at")
      .eq("user_id", PORTFOLIO_USER_ID)
      .order("display_order", { ascending: true })
      .order("name", { ascending: true });

    if (error || !data || data.length === 0) return DEFAULT_DISCIPLINES;
    return data as Discipline[];
  } catch {
    return DEFAULT_DISCIPLINES;
  }
}

export async function getPublicProjects(): Promise<Project[]> {
  if (!isSupabaseConfigured() || !supabase || !PORTFOLIO_USER_ID) {
    return DEFAULT_PROJECTS;
  }

  try {
    const { data, error } = await supabase
      .from("projects")
      .select(
        "*, discipline:discipline_id(id, name, slug), project_media(id, project_id, media_type, storage_path, public_url, caption, alt_text, ordre)"
      )
      .eq("user_id", PORTFOLIO_USER_ID)
      .eq("is_published", true)
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error || !data || data.length === 0) return DEFAULT_PROJECTS;

    return (data as Project[]).map((project) => ({
      ...project,
      project_media: [...(project.project_media ?? [])].sort(
        (a, b) => a.ordre - b.ordre
      ),
    }));
  } catch {
    return DEFAULT_PROJECTS;
  }
}

export async function getPublicProjectBySlug(slug: string): Promise<Project | null> {
  if (!isSupabaseConfigured() || !supabase || !PORTFOLIO_USER_ID) {
    return DEFAULT_PROJECTS.find((p) => p.slug === slug) ?? null;
  }

  try {
    const { data, error } = await supabase
      .from("projects")
      .select(
        "*, discipline:discipline_id(id, name, slug), project_media(id, project_id, media_type, storage_path, public_url, caption, alt_text, ordre)"
      )
      .eq("user_id", PORTFOLIO_USER_ID)
      .eq("slug", slug)
      .eq("is_published", true)
      .single();

    if (error || !data) {
      return DEFAULT_PROJECTS.find((p) => p.slug === slug) ?? null;
    }

    const project = data as Project;
    return {
      ...project,
      project_media: [...(project.project_media ?? [])].sort(
        (a, b) => a.ordre - b.ordre
      ),
    };
  } catch {
    return DEFAULT_PROJECTS.find((p) => p.slug === slug) ?? null;
  }
}

export async function getPublicServices(): Promise<ServiceItem[]> {
  if (!isSupabaseConfigured() || !supabase || !PORTFOLIO_USER_ID) {
    return DEFAULT_SERVICES;
  }

  try {
    const { data, error } = await supabase
      .from("services")
      .select("*")
      .eq("user_id", PORTFOLIO_USER_ID)
      .eq("is_active", true)
      .order("display_order", { ascending: true });

    if (error || !data || data.length === 0) return DEFAULT_SERVICES;
    return data as ServiceItem[];
  } catch {
    return DEFAULT_SERVICES;
  }
}

export async function getPublicPartners(): Promise<PartnerItem[]> {
  if (!isSupabaseConfigured() || !supabase || !PORTFOLIO_USER_ID) {
    return DEFAULT_PARTNERS;
  }

  try {
    const { data, error } = await supabase
      .from("partners")
      .select("*")
      .eq("user_id", PORTFOLIO_USER_ID)
      .eq("is_visible", true)
      .order("display_order", { ascending: true });

    if (error || !data) return DEFAULT_PARTNERS;
    return data as PartnerItem[];
  } catch {
    return DEFAULT_PARTNERS;
  }
}

export async function getPublicSiteSettings(): Promise<SiteSettings> {
  if (!isSupabaseConfigured() || !supabase || !PORTFOLIO_USER_ID) {
    return DEFAULT_SITE_SETTINGS;
  }

  try {
    const { data, error } = await supabase
      .from("site_settings")
      .select("*")
      .eq("user_id", PORTFOLIO_USER_ID)
      .single();

    if (error || !data) return DEFAULT_SITE_SETTINGS;
    return { ...DEFAULT_SITE_SETTINGS, ...(data as Partial<SiteSettings>) };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}
