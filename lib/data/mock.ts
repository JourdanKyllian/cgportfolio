export type GalleryCategory = "CSO" | "Dressage" | "Élevage" | "Éditions Limitées";

export interface ServiceOffering {
  readonly id: string;
  readonly number: string;
  readonly title: string;
  readonly description: string;
  readonly deliverable: string;
  readonly href: string;
}

export interface OrderStep {
  readonly number: string;
  readonly title: string;
  readonly description: string;
}

export interface FeaturedEvent {
  readonly id: string;
  readonly title: string;
  readonly location: string;
  readonly dateLabel: string;
  readonly category: GalleryCategory;
  readonly photoCount: number;
  readonly description: string;
  readonly imagePath: string;
  readonly imageAlt: string;
}

export interface GalleryItem {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly subtitle: string;
  readonly category: GalleryCategory;
  readonly location: string;
  readonly dateLabel: string;
  readonly priceLabel: string;
  readonly editionNote?: string;
  readonly photoCount?: number;
  readonly formatNote: string;
  readonly imagePath: string;
  readonly imageAlt: string;
  readonly aspect: "portrait" | "landscape";
}

export interface BookingServiceOption {
  readonly id: string;
  readonly title: string;
  readonly duration: string;
  readonly startingPrice: string;
  readonly summary: string;
}

export const STUDIO_CONTACT = {
  name: "CG Audiovisuel",
  tagline: "Photographie & Vidéo Équestre",
  email: "contact@cgaudiovisuel.fr",
  phone: "+33 6 42 18 90 34",
  location: "Normandie & Pays de la Loire — Déplacements France entière",
  instagram: "@cg.audiovisuel",
} as const;

export const SERVICES: readonly ServiceOffering[] = [
  {
    id: "concours",
    number: "01",
    title: "Reportage Événements & Concours",
    description:
      "Couverture complète de vos concours CSO, dressage et CCE avec mise en ligne rapide des galeries classées par épreuve et cavalier.",
    deliverable: "Galeries HD en ligne sous 48h",
    href: "/contact?prestation=concours",
  },
  {
    id: "elevages",
    number: "02",
    title: "Élevages & Portraits Équins",
    description:
      "Séances privées au haras ou en extérieur pour sublimer vos étalons, poulains et chevaux de sport dans une écriture sobre et intemporelle.",
    deliverable: "Reportage photo & film court",
    href: "/contact?prestation=elevage",
  },
  {
    id: "editions",
    number: "03",
    title: "Tirages d'Art & Éditions Limitées",
    description:
      "Sélection de clichés d'auteur numérotés et signés, imprimés sur papier Hahnemühle Fine Art pour collectionneurs et écuries d'exception.",
    deliverable: "Séries limitées à 15 exemplaires",
    href: "/galeries?categorie=Éditions%20Limitées",
  },
];

export const ORDER_STEPS: readonly OrderStep[] = [
  {
    number: "01",
    title: "Trouvez votre concours",
    description:
      "Parcourez les galeries d'événements par lieu, discipline ou date pour accéder directement à votre épreuve.",
  },
  {
    number: "02",
    title: "Sélectionnez vos clichés",
    description:
      "Visualisez les séries en plein écran, comparez les instants décisifs et choisissez vos formats numériques ou tirages.",
  },
  {
    number: "03",
    title: "Téléchargement HD ou tirage d'art",
    description:
      "Recevez vos fichiers haute définition sans filigrane ou vos tirages Fine Art préparés et expédiés avec soin.",
  },
];

export const FEATURED_EVENT: FeaturedEvent = {
  id: "cso-saumur-2026",
  title: "CSO International de Saumur",
  location: "Verrie, Saumur",
  dateLabel: "14 – 17 Mai 2026",
  category: "CSO",
  photoCount: 486,
  description:
    "Quatre jours d'épreuves internationales sur la grande piste en herbe : Grands Prix, jeunes chevaux et instants de détente en coulisses.",
  imagePath: "/images/cso-saumur.jpg",
  imageAlt: "Cavalier et cheval franchissant un oxer lors du CSO International de Saumur en noir et blanc",
};

export const GALLERY_ITEMS: readonly GalleryItem[] = [
  {
    id: "gal-saumur-gp",
    slug: "grand-prix-saumur",
    title: "Grand Prix 1m45 — Saumur",
    subtitle: "Série complète des barrages et remises des prix",
    category: "CSO",
    location: "Saumur (49)",
    dateLabel: "17 Mai 2026",
    priceLabel: "Dès 25 €",
    photoCount: 184,
    formatNote: "Fichier HD ou tirage Fine Art",
    imagePath: "/images/cso-saumur.jpg",
    imageAlt: "Cheval en suspension au-dessus d'un obstacle blanc au CSO de Saumur",
    aspect: "portrait",
  },
  {
    id: "gal-fontainebleau-dressage",
    slug: "grand-parquet-dressage",
    title: "Reprise Libre — Fontainebleau",
    subtitle: "Élégance du trot allongé et précision des figures",
    category: "Dressage",
    location: "Fontainebleau (77)",
    dateLabel: "03 Mai 2026",
    priceLabel: "Dès 25 €",
    photoCount: 142,
    formatNote: "Fichier HD ou tirage Fine Art",
    imagePath: "/images/dyptique-dressage.jpg",
    imageAlt: "Cheval gris et cavalier en reprise de dressage dans une carrière calme",
    aspect: "portrait",
  },
  {
    id: "gal-edition-regard",
    slug: "edition-regard-obscur",
    title: "Regard d'Écurie N°04",
    subtitle: "Clair-obscur à la lumière naturelle",
    category: "Éditions Limitées",
    location: "Haras du Pin (61)",
    dateLabel: "Édition 2026",
    priceLabel: "190 €",
    editionNote: "Édition limitée — 4 / 15",
    formatNote: "Tirage 40 × 50 cm sur Hahnemühle 310g",
    imagePath: "/images/portrait-elevage.jpg",
    imageAlt: "Portrait en clair-obscur d'un cheval émergeant de l'ombre de l'écurie",
    aspect: "portrait",
  },
  {
    id: "gal-edition-deauville",
    slug: "edition-brume-normande",
    title: "Brume Normande N°09",
    subtitle: "Galop matinal à marée basse",
    category: "Éditions Limitées",
    location: "Deauville (14)",
    dateLabel: "Édition 2026",
    priceLabel: "240 €",
    editionNote: "Édition limitée — 9 / 15",
    formatNote: "Tirage 50 × 70 cm numéroté et signé",
    imagePath: "/images/edition-plage.jpg",
    imageAlt: "Deux chevaux galopant sur une plage normande dans la brume matinale",
    aspect: "portrait",
  },
  {
    id: "gal-elevage-foulée",
    slug: "haras-saint-lo-elevage",
    title: "Haras de Saint-Lô — Présentation",
    subtitle: "Reportage d'élevage, modèles et allures en liberté",
    category: "Élevage",
    location: "Saint-Lô (50)",
    dateLabel: "19 Avril 2026",
    priceLabel: "Sur commande",
    photoCount: 96,
    formatNote: "Pack éleveur HD & vidéo verticale",
    imagePath: "/images/dyptique-detail.jpg",
    imageAlt: "Détail en noir et blanc des sabots d'un cheval dans le sable de la carrière",
    aspect: "portrait",
  },
  {
    id: "gal-cso-dinard",
    slug: "jumping-dinard-derby",
    title: "Jumping de Dinard — Épreuves Piste",
    subtitle: "Sélection des parcours sans faute et instants de paddock",
    category: "CSO",
    location: "Dinard (35)",
    dateLabel: "08 Avril 2026",
    priceLabel: "Dès 25 €",
    photoCount: 215,
    formatNote: "Fichier HD ou tirage Fine Art",
    imagePath: "/images/hero-poster.jpg",
    imageAlt: "Cheval de saut d'obstacles en plein effort sous une lumière dramatique",
    aspect: "portrait",
  },
];

export const BOOKING_SERVICES: readonly BookingServiceOption[] = [
  {
    id: "concours",
    title: "Reportage Concours",
    duration: "Journée ou week-end",
    startingPrice: "Sur devis",
    summary: "Couverture complète d'un événement, mise en ligne galerie & vente aux cavaliers.",
  },
  {
    id: "elevage",
    title: "Shooting Élevage",
    duration: "Demi-journée / Journée",
    startingPrice: "Dès 480 €",
    summary: "Portraits au modèle, allures en liberté et capsules vidéo pour vos chevaux à la vente.",
  },
  {
    id: "portrait",
    title: "Portrait Privé",
    duration: "2 heures",
    startingPrice: "Dès 260 €",
    summary: "Séance dédiée au couple cavalier-cheval aux écuries ou en extérieur.",
  },
];

export const TIME_SLOTS: readonly string[] = [
  "08:30",
  "10:00",
  "11:30",
  "14:00",
  "16:00",
  "17:30",
];
