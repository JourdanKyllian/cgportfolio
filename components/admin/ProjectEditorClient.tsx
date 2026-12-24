"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Eye,
  FileText,
  GripVertical,
  Hash,
  Image as ImageIcon,
  ImagePlus,
  Layers,
  Link2,
  Loader2,
  Plus,
  Save,
  Star,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { DEFAULT_DISCIPLINES, DEFAULT_PROJECTS } from "@/lib/data/editorial";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { MiniRichTextEditor } from "@/components/admin/MiniRichTextEditor";
import { DynamicSocialLinks } from "@/components/admin/DynamicSocialLinks";
import { AdminProjectEditorSkeleton } from "@/components/admin/AdminSkeletons";
import {
  getMediaUrl,
  getYoutubeEmbedUrl,
  uploadMediaToStorage,
} from "@/lib/storage";
import { formatBytes, optimizeImageToWebP } from "@/lib/mediaOptimize";
import { checkR2UploadAllowed } from "@/lib/r2Quota";
import { purgeCache } from "@/app/actions/revalidate";
import { recordAdminActivity } from "@/app/actions/auditLog";
import type { Discipline, Project } from "@/types";

interface ProjectEditorClientProps {
  readonly projectId?: string;
}

interface DetailPhoto {
  id: string;
  url: string;
  storagePath: string;
  caption: string;
}

interface ProjectDetailBlock {
  id: string;
  title: string;
  description: string;
  youtubeUrl: string;
  photos: DetailPhoto[];
}

type EditorTab = "essentiel" | "recit" | "details" | "apercu";
type VisibilityStatus = "public" | "inactif";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function ProjectEditorClient({ projectId }: ProjectEditorClientProps) {
  const router = useRouter();
  const isNew = !projectId;

  const [isLoading, setIsLoading] = useState(!isNew);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [activeTab, setActiveTab] = useState<EditorTab>("essentiel");
  const [feedback, setFeedback] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);

  // Drag & drop des sections Détails & zones upload
  const [draggedDetailId, setDraggedDetailId] = useState<string | null>(null);
  const [dragOverDetailId, setDragOverDetailId] = useState<string | null>(null);
  const [isDraggingCover, setIsDraggingCover] = useState(false);
  const [isDraggingPhotos, setIsDraggingPhotos] = useState(false);

  // Informations de base
  const [disciplines, setDisciplines] = useState<Discipline[]>([]);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEditedManually, setSlugEditedManually] = useState(false);
  const [disciplineId, setDisciplineId] = useState<string>("");
  const [visibility, setVisibility] = useState<VisibilityStatus>("public");
  const [location, setLocation] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [summary, setSummary] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [socialLinks, setSocialLinks] = useState<Record<string, string>>({});

  // Blocs Détails
  const [details, setDetails] = useState<ProjectDetailBlock[]>([]);
  const [activeDetailId, setActiveDetailId] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!isSupabaseConfigured() || !supabase) {
        setDisciplines(DEFAULT_DISCIPLINES);
        if (!isNew && projectId) {
          const demo = DEFAULT_PROJECTS.find((p) => String(p.id) === projectId);
          if (demo) {
            setTitle(demo.title);
            setSlug(demo.slug);
            setSlugEditedManually(true);
            setDisciplineId(demo.discipline_id ? String(demo.discipline_id) : "");
            setLocation(demo.location);
            setEventDate(demo.event_date);
            setSummary(demo.summary);
            setDescription(demo.description);
            setCoverUrl(demo.cover_url);
            setVisibility(demo.is_published ? "public" : "inactif");
            setIsFeatured(demo.is_featured);
            setTags(
              demo.discipline?.name
                ? [demo.discipline.name, "Reportage"]
                : ["Reportage"]
            );

            const demoPhotos: DetailPhoto[] = (demo.project_media ?? [])
              .filter((m) => m.media_type === "image")
              .map((m, idx) => ({
                id: `photo-${idx}-${Date.now()}`,
                url: m.public_url,
                storagePath: m.storage_path,
                caption: m.caption,
              }));

            const initialDetail: ProjectDetailBlock = {
              id: "detail-1",
              title: "Galerie du reportage",
              description: demo.summary || "",
              youtubeUrl: "",
              photos: demoPhotos,
            };
            setDetails([initialDetail]);
            setActiveDetailId(initialDetail.id);
          }
        }
        setIsLoading(false);
        return;
      }

      const { data: discData } = await supabase
        .from("disciplines")
        .select("*")
        .eq("user_id", process.env.NEXT_PUBLIC_PORTFOLIO_USER_ID)
        .order("display_order", { ascending: true });

      if (discData) setDisciplines(discData as Discipline[]);

      if (!isNew && projectId) {
        const { data: projData, error } = await supabase
          .from("projects")
          .select("*, project_media(*)")
          .eq("id", projectId)
          .eq("user_id", process.env.NEXT_PUBLIC_PORTFOLIO_USER_ID)
          .single();

        if (error || !projData) {
          router.replace("/admin/dashboard");
          return;
        }

        const p = projData as Project;
        setTitle(p.title);
        setSlug(p.slug);
        setSlugEditedManually(true);
        setDisciplineId(p.discipline_id ? String(p.discipline_id) : "");
        setLocation(p.location || "");
        setEventDate(p.event_date || "");
        setSummary(p.summary || "");
        setDescription(p.description || "");
        setCoverUrl(p.cover_url || "");
        setVisibility(p.is_published ? "public" : "inactif");
        setIsFeatured(p.is_featured);

        const media = [...(p.project_media ?? [])].sort(
          (a, b) => a.ordre - b.ordre
        );
        const videoMedia = media.find((m) => m.media_type === "video");
        const imageMedia: DetailPhoto[] = media
          .filter((m) => m.media_type === "image")
          .map((m, idx) => ({
            id: `photo-${m.id}-${idx}`,
            url: m.public_url,
            storagePath: m.storage_path,
            caption: m.caption,
          }));

        if (videoMedia || imageMedia.length > 0) {
          const block: ProjectDetailBlock = {
            id: "detail-1",
            title: videoMedia ? "Vidéothèque & Photos" : "Galerie photo",
            description: "",
            youtubeUrl: videoMedia?.public_url ?? "",
            photos: imageMedia,
          };
          setDetails([block]);
          setActiveDetailId(block.id);
        }
      }

      setIsLoading(false);
    };

    void load();
  }, [isNew, projectId, router]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugEditedManually) {
      setSlug(slugify(val));
    }
  };

  const addTag = (raw: string) => {
    const clean = raw.replace(/^#+/, "").trim();
    if (!clean) return;
    if (!tags.includes(clean)) {
      setTags((prev) => [...prev, clean]);
    }
    setTagInput("");
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTag(tagInput);
    }
  };

  const processCoverFile = async (file: File) => {
    setIsUploading(true);
    const optimized = await optimizeImageToWebP(file);
    const guard = await checkR2UploadAllowed(optimized.file.size);
    if (!guard.allowed) {
      setFeedback({
        text: guard.reason || "Transfert annulé : quota R2 dépassé.",
        type: "error",
      });
      setIsUploading(false);
      return;
    }
    const folder = `projects/${slug || "nouveau"}`;
    const res = await uploadMediaToStorage(optimized.file, folder);
    if ("error" in res) {
      setCoverUrl(URL.createObjectURL(optimized.file));
    } else {
      setCoverUrl(res.publicUrl);
    }
    if (optimized.wasConverted) {
      setFeedback({
        text: `Couverture optimisée en WebP (${formatBytes(optimized.originalBytes)} → ${formatBytes(optimized.optimizedBytes)}).`,
        type: "success",
      });
    }
    setIsUploading(false);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processCoverFile(file);
    e.target.value = "";
  };

  const addDetailBlock = () => {
    const newBlock: ProjectDetailBlock = {
      id: `detail-${Date.now()}`,
      title: `Détail ${details.length + 1}`,
      description: "",
      youtubeUrl: "",
      photos: [],
    };
    setDetails((prev) => [...prev, newBlock]);
    setActiveDetailId(newBlock.id);
  };

  const updateDetailBlock = (
    id: string,
    patch: Partial<ProjectDetailBlock>
  ) => {
    setDetails((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...patch } : d))
    );
  };

  const handleDetailDrop = (targetId: string) => {
    if (!draggedDetailId || draggedDetailId === targetId) {
      setDraggedDetailId(null);
      setDragOverDetailId(null);
      return;
    }
    const fromIdx = details.findIndex((d) => d.id === draggedDetailId);
    const toIdx = details.findIndex((d) => d.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;

    const copy = [...details];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    setDetails(copy);
    setDraggedDetailId(null);
    setDragOverDetailId(null);
  };

  const removeDetailBlock = (id: string) => {
    const remaining = details.filter((d) => d.id !== id);
    setDetails(remaining);
    if (activeDetailId === id) {
      setActiveDetailId(remaining[0]?.id ?? null);
    }
  };

  const processDetailPhotos = async (detailId: string, files: File[]) => {
    const imageFiles = files.filter((f) => f.type.startsWith("image/"));
    if (imageFiles.length === 0) return;

    setIsUploading(true);
    const folder = `projects/${slug || "nouveau"}/details`;
    const newPhotos: DetailPhoto[] = [];
    let totalBefore = 0;
    let totalAfter = 0;
    let convertedCount = 0;

    let runningAddedBytes = 0;

    for (const rawFile of imageFiles) {
      const optimized = await optimizeImageToWebP(rawFile);
      const guard = await checkR2UploadAllowed(
        runningAddedBytes + optimized.file.size
      );
      if (!guard.allowed) {
        setFeedback({
          text: guard.reason || "Transfert annulé : quota R2 dépassé.",
          type: "error",
        });
        break;
      }
      runningAddedBytes += optimized.file.size;
      totalBefore += optimized.originalBytes;
      totalAfter += optimized.optimizedBytes;
      if (optimized.wasConverted) convertedCount += 1;

      const res = await uploadMediaToStorage(optimized.file, folder);
      if ("error" in res) {
        newPhotos.push({
          id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url: URL.createObjectURL(optimized.file),
          storagePath: "",
          caption: "",
        });
      } else {
        newPhotos.push({
          id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url: res.publicUrl,
          storagePath: res.storagePath,
          caption: "",
        });
      }
    }

    setDetails((prev) =>
      prev.map((d) =>
        d.id === detailId ? { ...d, photos: [...d.photos, ...newPhotos] } : d
      )
    );
    if (!coverUrl && newPhotos[0]) {
      setCoverUrl(newPhotos[0].url);
    }
    if (convertedCount > 0) {
      setFeedback({
        text: `${convertedCount} photo(s) optimisée(s) en WebP (${formatBytes(totalBefore)} → ${formatBytes(totalAfter)}).`,
        type: "success",
      });
    }
    setIsUploading(false);
  };

  const handleDetailPhotosUpload = async (
    detailId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files ?? []);
    await processDetailPhotos(detailId, files);
    e.target.value = "";
  };

  const removeDetailPhoto = (detailId: string, photoId: string) => {
    setDetails((prev) =>
      prev.map((d) =>
        d.id === detailId
          ? { ...d, photos: d.photos.filter((p) => p.id !== photoId) }
          : d
      )
    );
  };

  const handleSave = async () => {
    setFeedback(null);

    if (!title.trim()) {
      setActiveTab("essentiel");
      setFeedback({ text: "Merci de saisir un titre de projet.", type: "error" });
      return;
    }

    if (!isSupabaseConfigured() || !supabase) {
      setFeedback({
        text: "Projet sauvegardé en aperçu local.",
        type: "success",
      });
      return;
    }

    const userId = process.env.NEXT_PUBLIC_PORTFOLIO_USER_ID;
    if (!userId) return;

    setIsSaving(true);
    const finalSlug = slug.trim() || slugify(title);
    const payload = {
      user_id: userId,
      title: title.trim(),
      slug: finalSlug,
      discipline_id: disciplineId ? Number(disciplineId) : null,
      location: location.trim(),
      event_date: eventDate.trim(),
      summary: summary.trim(),
      description: description.trim(),
      cover_url: coverUrl.trim(),
      is_published: visibility === "public",
      is_featured: isFeatured,
      updated_at: new Date().toISOString(),
    };

    let savedProjectId = projectId ? Number(projectId) : null;

    if (isNew) {
      const { data, error } = await supabase
        .from("projects")
        .insert([payload])
        .select("id")
        .single();

      if (error || !data) {
        setFeedback({
          text: error?.message || "Impossible de créer le projet.",
          type: "error",
        });
        setIsSaving(false);
        return;
      }
      savedProjectId = data.id;
    } else if (savedProjectId) {
      const { error } = await supabase
        .from("projects")
        .update(payload)
        .eq("id", savedProjectId);

      if (error) {
        setFeedback({ text: error.message, type: "error" });
        setIsSaving(false);
        return;
      }
    }

    if (savedProjectId) {
      await supabase
        .from("project_media")
        .delete()
        .eq("project_id", savedProjectId);

      const mediaRows: Array<{
        project_id: number;
        media_type: "image" | "video";
        storage_path: string;
        public_url: string;
        caption: string;
        alt_text: string;
        ordre: number;
      }> = [];

      let orderIdx = 1;
      for (const detail of details) {
        if (detail.youtubeUrl.trim()) {
          mediaRows.push({
            project_id: savedProjectId,
            media_type: "video",
            storage_path: "",
            public_url: detail.youtubeUrl.trim(),
            caption: detail.title,
            alt_text: detail.title,
            ordre: orderIdx++,
          });
        }
        for (const photo of detail.photos) {
          mediaRows.push({
            project_id: savedProjectId,
            media_type: "image",
            storage_path: photo.storagePath,
            public_url: photo.url,
            caption: photo.caption || detail.title,
            alt_text: photo.caption || title,
            ordre: orderIdx++,
          });
        }
      }

      if (mediaRows.length > 0) {
        await supabase.from("project_media").insert(mediaRows);
      }
    }

    const {
      data: { session },
    } = await supabase.auth.getSession();
    void recordAdminActivity(
      {
        actor: "Studio",
        action: isNew ? "Création" : "Modification",
        entity_type: "Projet",
        entity_label: title.trim(),
      },
      session?.access_token
    );

    await purgeCache(finalSlug);
    setIsSaving(false);

    if (isNew && savedProjectId) {
      router.replace(`/admin/dashboard/projet/${savedProjectId}`);
    } else {
      setFeedback({ text: "Projet enregistré.", type: "success" });
    }
  };

  if (isLoading) {
    return <AdminProjectEditorSkeleton />;
  }

  const activeDisciplineName =
    disciplines.find((d) => String(d.id) === disciplineId)?.name ?? null;
  const activeDetail =
    details.find((d) => d.id === activeDetailId) ?? details[0] ?? null;

  const tabs: {
    id: EditorTab;
    label: string;
    icon: typeof FileText;
    count?: number;
  }[] = [
    { id: "essentiel", label: "Essentiel", icon: FileText },
    { id: "recit", label: "Récit & Liens", icon: Link2 },
    {
      id: "details",
      label: "Détails & Médias",
      icon: Layers,
      count: details.length,
    },
    { id: "apercu", label: "Aperçu", icon: Eye },
  ];

  return (
    <div className="-m-5 flex h-[calc(100vh-4.5rem)] flex-col overflow-hidden p-5 sm:-m-8 sm:p-6 lg:-m-10 lg:h-screen lg:p-6">
      {/* BARRE SUPÉRIEURE PLEINE LARGEUR (compacte, bouton Enregistrer toujours visible) */}
      <header className="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-cg-shellstone pb-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/admin/dashboard"
            title="Retour aux projets"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-cg-shellstone bg-cg-white text-cg-ink transition-colors hover:border-cg-royale hover:text-cg-royale"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-semibold tracking-[0.18em] text-cg-muted uppercase">
                {isNew ? "Nouveau projet" : "Édition projet"}
              </span>
              <span
                className={`px-2 py-0.5 text-[9px] font-semibold tracking-[0.14em] uppercase ${
                  visibility === "public"
                    ? "bg-emerald-50 text-emerald-800"
                    : "bg-cg-shellstone/60 text-cg-muted"
                }`}
              >
                {visibility === "public" ? "Public" : "Inactif"}
              </span>
            </div>
            <h1 className="truncate text-base font-semibold text-cg-black sm:text-lg">
              {title || "Sans titre"}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <nav
            role="tablist"
            aria-label="Sections de l'éditeur"
            className="inline-flex border border-cg-shellstone bg-cg-white p-0.5"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? "bg-cg-royale text-cg-white"
                      : "text-cg-muted hover:text-cg-black"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{tab.label}</span>
                  {typeof tab.count === "number" && (
                    <span
                      className={`px-1.5 py-0.5 text-[10px] tabular-nums ${
                        isActive
                          ? "bg-cg-white/20 text-cg-white"
                          : "bg-cg-swan text-cg-royale"
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            disabled={isSaving}
            onClick={() => void handleSave()}
            className="inline-flex h-9 items-center gap-1.5 bg-cg-royale px-4 text-xs font-semibold tracking-[0.12em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire disabled:opacity-60"
          >
            {isSaving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            Enregistrer
          </button>
        </div>
      </header>

      {feedback && (
        <div
          className={`mb-3 flex shrink-0 items-center justify-between border px-4 py-2 text-xs font-medium ${
            feedback.type === "success"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-red-300 bg-red-50 text-red-800"
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* CONTENU PLEINE LARGEUR SANS SCROLL (sauf Aperçu) */}
      <div
        className={`min-h-0 flex-1 ${
          activeTab === "apercu" ? "overflow-y-auto" : "overflow-hidden"
        }`}
      >
        {/* ===== ONGLET 1 : ESSENTIEL (2 colonnes plein écran, zéro scroll) ===== */}
        {activeTab === "essentiel" && (
          <div className="grid h-full gap-5 border border-cg-shellstone bg-cg-white p-5 sm:p-6 lg:grid-cols-12">
            {/* Gauche : Infos principales */}
            <div className="flex flex-col justify-between space-y-4 lg:col-span-7">
              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-semibold tracking-[0.14em] text-cg-royale uppercase">
                    Titre du projet *
                  </label>
                  <input
                    required
                    type="text"
                    value={title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    placeholder="Ex : Grand Prix Pro Elite — Saumur"
                    className="mt-1 h-11 w-full border border-cg-shellstone bg-cg-swan/30 px-3.5 text-base font-medium text-cg-black focus:border-cg-royale focus:bg-cg-white focus:outline-none"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-[10px] font-semibold tracking-[0.14em] text-cg-muted uppercase">
                      Adresse URL (slug auto)
                    </label>
                    <div className="mt-1 flex h-10 items-center border border-cg-shellstone bg-cg-swan/30 px-3">
                      <span className="text-xs text-cg-muted">/galeries/</span>
                      <input
                        type="text"
                        value={slug}
                        onChange={(e) => {
                          setSlugEditedManually(true);
                          setSlug(e.target.value);
                        }}
                        className="w-full bg-transparent text-xs font-medium text-cg-ink focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold tracking-[0.14em] text-cg-muted uppercase">
                      Catégorie
                    </label>
                    <CustomSelect
                      value={disciplineId}
                      onChange={setDisciplineId}
                      className="mt-1"
                      buttonClassName="h-10 px-3 text-sm bg-cg-swan/30"
                      options={[
                        { value: "", label: "— Sans catégorie —" },
                        ...disciplines.map((d) => ({
                          value: String(d.id),
                          label: d.name,
                        })),
                      ]}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-[10px] font-semibold tracking-[0.14em] text-cg-muted uppercase">
                      Lieu
                    </label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Saumur (49)"
                      className="mt-1 h-10 w-full border border-cg-shellstone bg-cg-swan/30 px-3 text-sm focus:border-cg-royale focus:bg-cg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold tracking-[0.14em] text-cg-muted uppercase">
                      Date / Période
                    </label>
                    <input
                      type="text"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      placeholder="Mai 2026"
                      className="mt-1 h-10 w-full border border-cg-shellstone bg-cg-swan/30 px-3 text-sm focus:border-cg-royale focus:bg-cg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Visibilité & À la une */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-cg-shellstone pt-4">
                <div>
                  <p className="text-[11px] font-semibold text-cg-black uppercase">
                    Visibilité sur le portfolio
                  </p>
                  <p className="text-[11px] text-cg-muted">
                    Passez en « Inactif » pour masquer sans supprimer.
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="inline-flex border border-cg-shellstone p-0.5">
                    <button
                      type="button"
                      onClick={() => setVisibility("public")}
                      className={`px-3 py-1.5 text-[11px] font-semibold uppercase transition-colors ${
                        visibility === "public"
                          ? "bg-emerald-700 text-cg-white"
                          : "text-cg-muted hover:text-cg-black"
                      }`}
                    >
                      Public
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisibility("inactif")}
                      className={`px-3 py-1.5 text-[11px] font-semibold uppercase transition-colors ${
                        visibility === "inactif"
                          ? "bg-cg-black text-cg-white"
                          : "text-cg-muted hover:text-cg-black"
                      }`}
                    >
                      Inactif
                    </button>
                  </div>

                  <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-cg-ink uppercase">
                    <input
                      type="checkbox"
                      checked={isFeatured}
                      onChange={(e) => setIsFeatured(e.target.checked)}
                      className="h-4 w-4 accent-cg-royale"
                    />
                    <Star className="h-3.5 w-3.5 text-cg-quicksand" />
                    À la une
                  </label>
                </div>
              </div>
            </div>

            {/* Droite : Photo de couverture (Cloudflare R2) */}
            <div className="flex flex-col justify-between gap-3 border-t border-cg-shellstone pt-4 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
              <div>
                <p className="text-[10px] font-semibold tracking-[0.14em] text-cg-royale uppercase">
                  Photo de couverture (Cloudflare R2)
                </p>
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingCover(true);
                  }}
                  onDragLeave={() => setIsDraggingCover(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingCover(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file && file.type.startsWith("image/")) {
                      void processCoverFile(file);
                    }
                  }}
                  className={`relative mt-2 aspect-[16/10] w-full overflow-hidden border transition-colors ${
                    isDraggingCover
                      ? "border-2 border-dashed border-cg-royale bg-cg-royale/20"
                      : "border-cg-shellstone bg-cg-black"
                  }`}
                >
                  {coverUrl ? (
                    <img
                      src={getMediaUrl(coverUrl)}
                      alt="Couverture"
                      className="h-full w-full object-cover grayscale contrast-105"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-1 px-4 text-center text-xs text-cg-white/70">
                      <Upload className="h-5 w-5 text-cg-quicksand" />
                      <span>Glissez une photo ici (conversion WebP auto)</span>
                    </div>
                  )}
                  {isDraggingCover && (
                    <div className="absolute inset-0 flex items-center justify-center bg-cg-royale/80 text-xs font-semibold tracking-[0.14em] text-cg-white uppercase">
                      Déposez pour convertir en WebP
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-2.5">
                <label className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 bg-cg-royale px-4 text-xs font-semibold tracking-[0.12em] text-cg-white uppercase transition-colors hover:bg-cg-sapphire">
                  <Upload className="h-3.5 w-3.5" />
                  {isUploading ? "Téléversement…" : "Importer une couverture"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCoverUpload}
                    className="hidden"
                  />
                </label>
                <input
                  type="text"
                  value={coverUrl}
                  onChange={(e) => setCoverUrl(e.target.value)}
                  placeholder="https://media.cgaudiovisuel.fr/projects/..."
                  className="h-9 w-full border border-cg-shellstone bg-cg-swan/30 px-3 text-xs text-cg-muted focus:border-cg-royale focus:bg-cg-white focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* ===== ONGLET 2 : RÉCIT & LIENS (2 colonnes plein écran, zéro scroll) ===== */}
        {activeTab === "recit" && (
          <div className="grid h-full gap-5 border border-cg-shellstone bg-cg-white p-5 sm:p-6 lg:grid-cols-12">
            <div className="flex flex-col space-y-4 lg:col-span-7">
              <div>
                <label className="block text-[10px] font-semibold tracking-[0.14em] text-cg-royale uppercase">
                  Accroche courte (affichée sur les cartes)
                </label>
                <input
                  type="text"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Une phrase concise présentant le projet…"
                  className="mt-1 h-10 w-full border border-cg-shellstone bg-cg-swan/30 px-3.5 text-sm focus:border-cg-royale focus:bg-cg-white focus:outline-none"
                />
              </div>

              <div className="flex min-h-0 flex-1 flex-col">
                <label className="block text-[10px] font-semibold tracking-[0.14em] text-cg-royale uppercase">
                  Description complète
                </label>
                <div className="mt-1">
                  <MiniRichTextEditor
                    value={description}
                    onChange={setDescription}
                    placeholder="Racontez le contexte du tournage, l'événement, l'ambiance…"
                    minHeight="180px"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold tracking-[0.14em] text-cg-royale uppercase">
                  Tags (#hashtags)
                </label>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 border border-cg-shellstone bg-cg-swan/30 px-3 py-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 border border-cg-royale/25 bg-cg-white px-2 py-0.5 text-xs font-medium text-cg-royale"
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() =>
                          setTags((prev) => prev.filter((t) => t !== tag))
                        }
                        className="text-cg-muted hover:text-red-700"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                  <div className="flex min-w-[140px] flex-1 items-center gap-1.5">
                    <Hash className="h-3.5 w-3.5 text-cg-muted" />
                    <input
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={handleTagKeyDown}
                      onBlur={() => addTag(tagInput)}
                      placeholder="Ajouter un tag (Entrée)…"
                      className="w-full bg-transparent text-xs focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-cg-shellstone pt-4 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
              <p className="mb-1 text-[10px] font-semibold tracking-[0.14em] text-cg-royale uppercase">
                Réseaux liés (Client / Entreprise)
              </p>
              <p className="mb-3 text-xs text-cg-muted">
                Ajoutez les réseaux sociaux du client ou de l’événement.
              </p>
              <DynamicSocialLinks
                links={socialLinks}
                onChange={setSocialLinks}
              />
            </div>
          </div>
        )}

        {/* ===== ONGLET 3 : DÉTAILS & MÉDIAS (Drag & Drop à gauche + Édition compacte à droite) ===== */}
        {activeTab === "details" && (
          <div className="grid h-full gap-5 lg:grid-cols-12">
            {/* Liste Drag & Drop à gauche (comme Zénith, sans flèches ↑/↓) */}
            <aside className="flex flex-col border border-cg-shellstone bg-cg-white lg:col-span-3">
              <div className="flex shrink-0 items-center justify-between border-b border-cg-shellstone px-4 py-3">
                <span className="text-[11px] font-semibold tracking-[0.16em] text-cg-royale uppercase">
                  Détails ({details.length})
                </span>
                <span className="text-[10px] text-cg-muted">Glisser-déposer</span>
              </div>

              <div className="flex-1 space-y-1.5 overflow-y-auto p-3">
                {details.length === 0 ? (
                  <p className="py-6 text-center text-xs text-cg-muted">
                    Aucune section.
                  </p>
                ) : (
                  details.map((detail, idx) => {
                    const isSelected = detail.id === activeDetail?.id;
                    const isDragOver = dragOverDetailId === detail.id;
                    return (
                      <div
                        key={detail.id}
                        draggable
                        onDragStart={() => setDraggedDetailId(detail.id)}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOverDetailId(detail.id);
                        }}
                        onDragLeave={() => setDragOverDetailId(null)}
                        onDrop={(e) => {
                          e.preventDefault();
                          handleDetailDrop(detail.id);
                        }}
                        onDragEnd={() => {
                          setDraggedDetailId(null);
                          setDragOverDetailId(null);
                        }}
                        onClick={() => setActiveDetailId(detail.id)}
                        className={`flex cursor-grab items-center justify-between gap-2 border p-2.5 transition-colors active:cursor-grabbing ${
                          isDragOver
                            ? "border-cg-quicksand bg-cg-quicksand/20"
                            : isSelected
                              ? "border-cg-royale bg-cg-royale text-cg-white"
                              : "border-cg-shellstone bg-cg-swan/40 hover:border-cg-royale"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <GripVertical
                            className={`h-4 w-4 shrink-0 ${
                              isSelected ? "text-cg-quicksand" : "text-cg-muted"
                            }`}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold">
                              {detail.title || `Détail ${idx + 1}`}
                            </p>
                            <div
                              className={`mt-0.5 flex items-center gap-2.5 text-[10px] tabular-nums ${
                                isSelected ? "text-cg-white/75" : "text-cg-muted"
                              }`}
                            >
                              <span className="font-semibold">{idx + 1}</span>
                              {detail.youtubeUrl.trim() && (
                                <Video className="h-3 w-3" />
                              )}
                              <span className="inline-flex items-center gap-0.5">
                                <ImageIcon className="h-3 w-3" />
                                {detail.photos.length}
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeDetailBlock(detail.id);
                          }}
                          title="Supprimer"
                          className={`p-1 ${
                            isSelected
                              ? "text-cg-white/70 hover:text-red-300"
                              : "text-cg-muted hover:text-red-700"
                          }`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}

                <button
                  type="button"
                  onClick={addDetailBlock}
                  className="mt-2 flex h-10 w-full items-center justify-center gap-1.5 border border-dashed border-cg-royale/60 bg-cg-swan/30 text-[11px] font-semibold tracking-[0.12em] text-cg-royale uppercase transition-colors hover:bg-cg-royale hover:text-cg-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Ajouter un détail
                </button>
              </div>
            </aside>

            {/* Zone d'édition compacte en 2 colonnes à droite */}
            <div className="flex flex-col overflow-hidden border border-cg-shellstone bg-cg-white p-5 lg:col-span-9">
              {!activeDetail ? (
                <div className="flex flex-1 flex-col items-center justify-center text-center">
                  <Layers className="h-8 w-8 text-cg-muted/40" />
                  <p className="mt-2 text-sm font-medium text-cg-black">
                    Aucune section sélectionnée
                  </p>
                  <button
                    type="button"
                    onClick={addDetailBlock}
                    className="mt-3 inline-flex h-9 items-center gap-1.5 bg-cg-royale px-4 text-xs font-semibold text-cg-white uppercase"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Créer un détail
                  </button>
                </div>
              ) : (
                <div className="grid h-full gap-5 lg:grid-cols-12">
                  {/* Titre + Description */}
                  <div className="flex flex-col space-y-3 lg:col-span-6">
                    <div>
                      <label className="block text-[10px] font-semibold tracking-[0.14em] text-cg-royale uppercase">
                        Titre du détail
                      </label>
                      <input
                        type="text"
                        value={activeDetail.title}
                        onChange={(e) =>
                          updateDetailBlock(activeDetail.id, {
                            title: e.target.value,
                          })
                        }
                        placeholder="Ex : Vidéothèque, Cérémonie…"
                        className="mt-1 h-10 w-full border border-cg-shellstone bg-cg-swan/30 px-3 text-sm font-medium focus:border-cg-royale focus:bg-cg-white focus:outline-none"
                      />
                    </div>

                    <div className="flex-1">
                      <label className="block text-[10px] font-semibold tracking-[0.14em] text-cg-royale uppercase">
                        Description (mise en forme)
                      </label>
                      <div className="mt-1">
                        <MiniRichTextEditor
                          key={activeDetail.id}
                          value={activeDetail.description}
                          onChange={(val) =>
                            updateDetailBlock(activeDetail.id, {
                              description: val,
                            })
                          }
                          placeholder="Description de cette section…"
                          minHeight="170px"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Vidéo YouTube + Photos multiples R2 */}
                  <div className="flex flex-col space-y-4 border-t border-cg-shellstone pt-4 lg:col-span-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
                    <div>
                      <label className="block text-[10px] font-semibold tracking-[0.14em] text-cg-royale uppercase">
                        Vidéo YouTube (1 lien)
                      </label>
                      <input
                        type="url"
                        value={activeDetail.youtubeUrl}
                        onChange={(e) =>
                          updateDetailBlock(activeDetail.id, {
                            youtubeUrl: e.target.value,
                          })
                        }
                        placeholder="https://www.youtube.com/watch?v=..."
                        className="mt-1 h-9 w-full border border-cg-shellstone bg-cg-swan/30 px-3 text-xs focus:border-cg-royale focus:bg-cg-white focus:outline-none"
                      />
                      {getYoutubeEmbedUrl(activeDetail.youtubeUrl) && (
                        <div className="mt-2 aspect-video max-h-36 w-full overflow-hidden border border-cg-shellstone bg-cg-black">
                          <iframe
                            src={getYoutubeEmbedUrl(activeDetail.youtubeUrl)!}
                            title={activeDetail.title}
                            className="h-full w-full border-0"
                          />
                        </div>
                      )}
                    </div>

                    <div className="flex min-h-0 flex-1 flex-col">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-[10px] font-semibold tracking-[0.14em] text-cg-royale uppercase">
                          Photos R2 ({activeDetail.photos.length})
                        </label>
                        <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 bg-cg-royale px-3 text-[10px] font-semibold tracking-[0.1em] text-cg-white uppercase hover:bg-cg-sapphire">
                          <ImagePlus className="h-3.5 w-3.5" />
                          {isUploading ? "Import…" : "Ajouter"}
                          <input
                            type="file"
                            multiple
                            accept="image/*"
                            onChange={(e) =>
                              void handleDetailPhotosUpload(activeDetail.id, e)
                            }
                            className="hidden"
                          />
                        </label>
                      </div>

                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDraggingPhotos(true);
                        }}
                        onDragLeave={() => setIsDraggingPhotos(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setIsDraggingPhotos(false);
                          const files = Array.from(e.dataTransfer.files ?? []);
                          if (files.length > 0) {
                            void processDetailPhotos(activeDetail.id, files);
                          }
                        }}
                        className={`mt-2 flex-1 overflow-y-auto transition-colors ${
                          isDraggingPhotos
                            ? "border-2 border-dashed border-cg-royale bg-cg-royale/10 p-2"
                            : ""
                        }`}
                      >
                        {activeDetail.photos.length === 0 ? (
                          <div className="flex h-28 flex-col items-center justify-center gap-1 border border-dashed border-cg-shellstone bg-cg-swan/30 px-4 text-center text-xs text-cg-muted">
                            <ImagePlus className="h-5 w-5 text-cg-royale/60" />
                            <span>
                              Glissez-déposez vos photos ici (WebP auto)
                            </span>
                          </div>
                        ) : (
                          <div className="grid grid-cols-3 gap-2">
                            {activeDetail.photos.map((photo) => (
                              <div
                                key={photo.id}
                                className="group relative aspect-[4/3] overflow-hidden border border-cg-shellstone bg-cg-black"
                              >
                                <img
                                  src={getMediaUrl(photo.url)}
                                  alt={photo.caption || activeDetail.title}
                                  className="h-full w-full object-cover grayscale"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    removeDetailPhoto(activeDetail.id, photo.id)
                                  }
                                  title="Retirer"
                                  className="absolute top-1 right-1 inline-flex h-5 w-5 items-center justify-center bg-cg-black/80 text-cg-white opacity-0 transition-opacity group-hover:opacity-100 hover:bg-red-700"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ===== ONGLET 4 : APERÇU (le seul onglet qui scrolle librement) ===== */}
        {activeTab === "apercu" && (
          <div className="mx-auto max-w-4xl space-y-8 border border-cg-shellstone bg-cg-white p-6 sm:p-10">
            {coverUrl && (
              <div className="relative aspect-[16/9] overflow-hidden bg-cg-black">
                <img
                  src={getMediaUrl(coverUrl)}
                  alt={title}
                  className="h-full w-full object-cover grayscale contrast-105"
                />
                {activeDisciplineName && (
                  <span className="absolute top-4 left-4 bg-cg-royale px-3 py-1 text-[10px] font-semibold tracking-[0.18em] text-cg-quicksand uppercase">
                    {activeDisciplineName}
                  </span>
                )}
              </div>
            )}

            <div>
              <p className="text-xs text-cg-muted">
                {[location, eventDate].filter(Boolean).join(" • ") ||
                  "Aperçu éditorial"}
              </p>
              <h2 className="mt-1.5 text-3xl font-semibold text-cg-black">
                {title || "Sans titre"}
              </h2>
              {summary && (
                <p className="mt-3 text-base leading-relaxed text-cg-muted">
                  {summary}
                </p>
              )}
              {description && (
                <div
                  className="mt-5 space-y-2 text-sm leading-relaxed text-cg-ink [&_ul]:list-disc [&_ul]:pl-5"
                  dangerouslySetInnerHTML={{ __html: description }}
                />
              )}
              {tags.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="border border-cg-shellstone bg-cg-swan/60 px-2.5 py-1 text-xs font-medium text-cg-royale"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {details.map((detail) => {
              const embedUrl = getYoutubeEmbedUrl(detail.youtubeUrl);
              return (
                <div
                  key={detail.id}
                  className="space-y-4 border-t border-cg-shellstone pt-6"
                >
                  <h3 className="text-xl font-semibold text-cg-black">
                    {detail.title}
                  </h3>
                  {detail.description && (
                    <div
                      className="text-sm leading-relaxed text-cg-muted [&_ul]:list-disc [&_ul]:pl-5"
                      dangerouslySetInnerHTML={{ __html: detail.description }}
                    />
                  )}
                  {embedUrl && (
                    <div className="aspect-video overflow-hidden bg-cg-black">
                      <iframe
                        src={embedUrl}
                        title={detail.title}
                        allowFullScreen
                        className="h-full w-full border-0"
                      />
                    </div>
                  )}
                  {detail.photos.length > 0 && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {detail.photos.map((photo) => (
                        <div
                          key={photo.id}
                          className="aspect-[4/3] overflow-hidden border border-cg-shellstone bg-cg-black"
                        >
                          <img
                            src={getMediaUrl(photo.url)}
                            alt={photo.caption || detail.title}
                            className="h-full w-full object-cover grayscale"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
