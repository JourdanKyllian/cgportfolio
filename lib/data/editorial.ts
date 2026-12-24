import type {
  Discipline,
  PartnerItem,
  Project,
  ServiceItem,
  SiteSettings,
} from "@/types";

export const STUDIO_CONTACT = {
  name: "CG Audiovisuel",
  tagline: "Photographie & Vidéo Équestre",
  email: "contact@cgaudiovisuel.fr",
  phone: "+33 6 42 18 90 34",
  location: "Normandie & Pays de la Loire — Déplacements France entière",
  instagram: "@cg.audiovisuel",
} as const;

export const TIME_SLOTS: readonly string[] = [
  "09:00 — 10:30",
  "11:00 — 12:30",
  "14:30 — 16:00",
  "16:30 — 18:00",
] as const;

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  hero_mode: "image",
  hero_image_url: "/images/hero-poster.jpg",
  hero_video_url: "",
  contact_email: STUDIO_CONTACT.email,
  phone: STUDIO_CONTACT.phone,
  location_label: STUDIO_CONTACT.location,
  social_links: {
    instagram: "https://instagram.com/cg.audiovisuel",
  },
};

export const DEFAULT_DISCIPLINES: Discipline[] = [
  { id: 1, user_id: "local", name: "CSO", slug: "cso", display_order: 1, created_at: "2026-01-01" },
  { id: 2, user_id: "local", name: "Dressage", slug: "dressage", display_order: 2, created_at: "2026-01-01" },
  { id: 3, user_id: "local", name: "Élevage", slug: "elevage", display_order: 3, created_at: "2026-01-01" },
  { id: 4, user_id: "local", name: "Portrait", slug: "portrait", display_order: 4, created_at: "2026-01-01" },
];

export const DEFAULT_SERVICES: ServiceItem[] = [
  {
    id: "concours",
    slug: "concours",
    number: "01",
    title: "Concours & Événements Équestres",
    summary:
      "Couverture photographique et vidéo complète de vos concours CSO, dressage et CCE : ambiance de piste, passages clés et remises des prix.",
    deliverables: [
      "Reportage photo haute définition",
      "Aftermovie ou capsule vidéo verticale",
      "Sélection presse & communication organisateur",
    ],
    formats: ["Reportage Photo HD", "Vidéo 4K / Reels", "Livraison Cloud"],
    display_order: 1,
    is_active: true,
  },
  {
    id: "elevage",
    slug: "elevage",
    number: "02",
    title: "Reportages d’Élevages & Haras",
    summary:
      "Immersion au cœur de votre structure pour valoriser vos étalons, poulinières, jeunes chevaux et infrastructures dans une esthétique intemporelle.",
    deliverables: [
      "Série éditoriale en lumière naturelle",
      "Portraits au modèle & en liberté",
      "Film de présentation d’écurie ou d’élevage",
    ],
    formats: ["Série Éditoriale", "Film Court", "Kit Réseaux"],
    display_order: 2,
    is_active: true,
  },
  {
    id: "portrait",
    slug: "portrait",
    number: "03",
    title: "Portraits Cavaliers & Identité Visuelle",
    summary:
      "Séances sur-mesure dédiées aux cavaliers professionnels, sponsors et marques équestres souhaitant affirmer une image sobre et exigeante.",
    deliverables: [
      "Direction artistique & repérage",
      "Portraits couple cavalier-cheval",
      "Visuels dédiés dossiers sponsoring & presse",
    ],
    formats: ["Noir & Blanc Contrasté", "Couleur Étalonnée", "Format Éditorial"],
    display_order: 3,
    is_active: true,
  },
];

export const DEFAULT_PROJECTS: Project[] = [
  {
    id: 1,
    user_id: "local",
    discipline_id: 1,
    title: "Grand Prix Pro Elite — Saumur",
    slug: "grand-prix-saumur",
    location: "Saumur (49)",
    event_date: "Mai 2026",
    summary:
      "Trois jours de compétition en piste d'honneur : tension du paddock, suspension sur l'oxer final et instants de complicité à la sortie de piste.",
    description:
      "<p>Reportage complet réalisé sur la grande piste de Saumur lors du Grand Prix Pro Elite. L'approche privilégie le noir et blanc contrasté pour isoler le geste du cheval et la concentration du cavalier.</p><p>L'ensemble de la série documente autant la performance sportive que les préparatifs discrets aux écuries.</p>",
    cover_url: "/images/cso-saumur.jpg",
    is_published: true,
    is_featured: true,
    display_order: 1,
    created_at: "2026-05-18T10:00:00Z",
    discipline: { id: 1, name: "CSO", slug: "cso" },
    project_media: [
      {
        id: 101,
        project_id: 1,
        media_type: "image",
        storage_path: "",
        public_url: "/images/cso-saumur.jpg",
        caption: "Passage sur la rivière — Grand Prix Pro Elite",
        alt_text: "Cavalier et cheval en saut d'obstacles à Saumur",
        ordre: 1,
      },
      {
        id: 102,
        project_id: 1,
        media_type: "image",
        storage_path: "",
        public_url: "/images/hero-poster.jpg",
        caption: "Planche d'appel sur le vertical d'honneur",
        alt_text: "Cheval de CSO franchissant un obstacle en noir et blanc",
        ordre: 2,
      },
      {
        id: 103,
        project_id: 1,
        media_type: "image",
        storage_path: "",
        public_url: "/images/dyptique-detail.jpg",
        caption: "Travail sur le sable — détente matinale",
        alt_text: "Détail des membres d'un cheval dans le sable",
        ordre: 3,
      },
    ],
  },
  {
    id: 2,
    user_id: "local",
    discipline_id: 2,
    title: "Reprise Libre en Musique — Deauville",
    slug: "dressage-deauville",
    location: "Pôle International du Cheval, Deauville",
    event_date: "Avril 2026",
    summary:
      "Précision du piaffer, amplitude du trot allongé et retenue du geste sous la lumière rasante de fin d'après-midi normande.",
    description:
      "<p>Série photographique dédiée aux épreuves de dressage de niveau Grand Prix. Chaque cliché cherche l'équilibre exact entre légèreté de l'attitude et puissance musculaire.</p>",
    cover_url: "/images/dyptique-dressage.jpg",
    is_published: true,
    is_featured: false,
    display_order: 2,
    created_at: "2026-04-12T10:00:00Z",
    discipline: { id: 2, name: "Dressage", slug: "dressage" },
    project_media: [
      {
        id: 201,
        project_id: 2,
        media_type: "image",
        storage_path: "",
        public_url: "/images/dyptique-dressage.jpg",
        caption: "Appuyer au trot — Carrière d'honneur",
        alt_text: "Cheval gris et cavalier en reprise de dressage",
        ordre: 1,
      },
      {
        id: 202,
        project_id: 2,
        media_type: "image",
        storage_path: "",
        public_url: "/images/dyptique-detail.jpg",
        caption: "Justesse de l'engagement",
        alt_text: "Détail des sabots et membres dans le sable",
        ordre: 2,
      },
    ],
  },
  {
    id: 3,
    user_id: "local",
    discipline_id: 3,
    title: "Haras de Brullemail — Matin d’Élevage",
    slug: "haras-brullemail-elevage",
    location: "Orne, Normandie",
    event_date: "Mars 2026",
    summary:
      "Reportage immersif au lever du jour : présentation des étalons, poulains dans les herbages et portraits calmes au box.",
    description:
      "<p>Une journée complète au sein de l'élevage pour constituer la banque d'images annuelle du haras : site web, catalogue étalons et communication internationale.</p>",
    cover_url: "/images/portrait-elevage.jpg",
    is_published: true,
    is_featured: false,
    display_order: 3,
    created_at: "2026-03-22T10:00:00Z",
    discipline: { id: 3, name: "Élevage", slug: "elevage" },
    project_media: [
      {
        id: 301,
        project_id: 3,
        media_type: "image",
        storage_path: "",
        public_url: "/images/portrait-elevage.jpg",
        caption: "Portrait au modèle dans la cour d'honneur",
        alt_text: "Portrait d'un cheval d'élevage en noir et blanc",
        ordre: 1,
      },
      {
        id: 302,
        project_id: 3,
        media_type: "image",
        storage_path: "",
        public_url: "/images/edition-plage.jpg",
        caption: "Galop matinal sur la côte normande",
        alt_text: "Cheval au galop sur la plage en noir et blanc",
        ordre: 2,
      },
    ],
  },
  {
    id: 4,
    user_id: "local",
    discipline_id: 4,
    title: "Galop d’Aube — Côte Fleurie",
    slug: "galop-aube-cote-fleurie",
    location: "Cabourg (14)",
    event_date: "Février 2026",
    summary:
      "Séance privée à marée basse : lignes pures, embruns et contraste affirmé entre le sable mouillé et l'écume.",
    description:
      "<p>Séance matinale réalisée avec un cavalier professionnel pour illustrer sa nouvelle identité de marque et ses dossiers partenaires.</p>",
    cover_url: "/images/edition-plage.jpg",
    is_published: true,
    is_featured: false,
    display_order: 4,
    created_at: "2026-02-14T10:00:00Z",
    discipline: { id: 4, name: "Portrait", slug: "portrait" },
    project_media: [
      {
        id: 401,
        project_id: 4,
        media_type: "image",
        storage_path: "",
        public_url: "/images/edition-plage.jpg",
        caption: "Ligne d'horizon — Cabourg, 7h15",
        alt_text: "Cheval au galop sur la plage au lever du jour",
        ordre: 1,
      },
      {
        id: 402,
        project_id: 4,
        media_type: "image",
        storage_path: "",
        public_url: "/images/portrait-elevage.jpg",
        caption: "Retour au calme après le travail",
        alt_text: "Portrait équin en lumière naturelle",
        ordre: 2,
      },
    ],
  },
];

export const DEFAULT_PARTNERS: PartnerItem[] = [];
