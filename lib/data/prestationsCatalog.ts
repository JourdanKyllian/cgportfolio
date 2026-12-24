export interface CatalogPrestationItem {
  readonly id: string;
  readonly title: string;
  readonly subject: string;
  readonly summary: string;
  readonly deliverables: readonly string[];
  readonly formats: readonly string[];
}

export interface CatalogPrestationCategory {
  readonly id: string;
  readonly label: string;
  readonly summary: string;
  readonly items: readonly CatalogPrestationItem[];
}

export const DEFAULT_CONTACT_SUBJECT = "Autre — Demande spontanée";

function makeItem(
  categoryPrefix: string,
  id: string,
  title: string,
  summary: string,
  deliverables: readonly string[],
  formats: readonly string[]
): CatalogPrestationItem {
  return {
    id,
    title,
    subject: `${categoryPrefix} — ${title}`,
    summary,
    deliverables,
    formats,
  };
}

export const PRESTATION_CATEGORIES: readonly CatalogPrestationCategory[] = [
  {
    id: "photographie",
    label: "Photographie Équestre & Événementielle",
    summary:
      "Couverture photographique sur le terrain en noir et blanc contrasté ou couleur étalonnée, dédiée aux concours, écuries et élevages.",
    items: [
      makeItem(
        "Photographie",
        "concours-equestres",
        "Concours Équestres (CSO, Dressage, CCE)",
        "Suivi complet de vos épreuves en piste d'honneur et au paddock : précision du saut, attitude en dressage, remises des prix et coulisses.",
        [
          "Couverture complète sur une ou plusieurs journées",
          "Sélection rigoureuse & traitement noir et blanc contrasté",
          "Galerie haute définition prête pour la presse et les réseaux",
        ],
        ["HD Web & Print", "Noir & Blanc / Couleur", "Livraison 48h"]
      ),
      makeItem(
        "Photographie",
        "centres-equestres",
        "Centres Équestres & Écuries",
        "Reportage immersif au cœur de votre structure pour valoriser vos installations, vos enseignants, vos cavaliers et la vie quotidienne des écuries.",
        [
          "Repérage des meilleurs créneaux de lumière naturelle",
          "Portraits d'équipe, séances de travail et ambiance d'écurie",
          "Banque d'images annuelle pour site web et plaquettes",
        ],
        ["Banque d'images", "Format Web & Print", "Droits de diffusion"]
      ),
      makeItem(
        "Photographie",
        "elevages-haras",
        "Élevages, Haras & Portraits Équins",
        "Séances privées au haras ou en extérieur pour sublimer vos étalons, poulinières et poulains dans une écriture sobre et intemporelle.",
        [
          "Portraits au modèle, en liberté et en main",
          "Mise en valeur de la morphologie et des allures",
          "Clichés optimisés pour catalogues étalons et dossiers de vente",
        ],
        ["Série Éditoriale", "Catalogue Étalons", "Haute Résolution"]
      ),
      makeItem(
        "Photographie",
        "horse-ball-photo",
        "Horse-Ball & Disciplines Dynamiques",
        "Captation haute vitesse adaptée à l'intensité du horse-ball et des sports équestres collectifs, en manège couvert comme en extérieur.",
        [
          "Suivi des phases de jeu, ramassages et tirs au but",
          "Gestion maîtrisée des faibles luminosités en manège",
          "Sélection dédiée aux clubs, équipes et organisateurs",
        ],
        ["Rafale Haute Vitesse", "Pack Club / Équipe", "Livraison Rapide"]
      ),
    ],
  },
  {
    id: "video",
    label: "Vidéo & Production Audiovisuelle",
    summary:
      "Films de marque, aftermovies d'événements et capsules dynamiques pensés pour développer la visibilité de vos projets.",
    items: [
      makeItem(
        "Vidéo",
        "aftermovie-concours",
        "Aftermovie Concours & Événements",
        "Film récapitulatif rythmé capturant l'énergie sportive, les moments forts en piste, le public et l'atmosphère de votre événement.",
        [
          "Captation multi-plans 4K stabilisée + prise de son d'ambiance",
          "Montage dynamique, sound design et étalonnage cinéma",
          "Version longue + déclinaison teaser vertical pour les réseaux",
        ],
        ["4K 16:9", "Format Vertical 9:16", "Sound Design"]
      ),
      makeItem(
        "Vidéo",
        "film-haras-ecurie",
        "Film de Présentation Haras & Écurie",
        "Film vitrine immersif pour présenter votre savoir-faire, vos infrastructures et votre philosophie auprès de vos clients et partenaires.",
        [
          "Écriture du déroulé et direction artistique sur mesure",
          "Plans au sol, ralentis et séquences d'atmosphère",
          "Intégration de titrages sobres à votre image",
        ],
        ["Film Vitrine 4K", "Étalonnage Cinéma", "Sous-titrage FR/EN"]
      ),
      makeItem(
        "Vidéo",
        "capsules-reseaux",
        "Capsules Réseaux Sociaux & Sponsors",
        "Formats courts et percutants conçus pour mettre en avant un cavalier, un cheval ou un partenaire sur Instagram, TikTok et LinkedIn.",
        [
          "Tournage ciblé à l'entraînement ou en compétition",
          "Montage vertical nerveux adapté aux codes actuels",
          "Livrables prêts à publier pour valoriser vos sponsors",
        ],
        ["Reels / Shorts 9:16", "Haute Rétention", "Pack Mensuel possible"]
      ),
    ],
  },
  {
    id: "mariage",
    label: "Mariage & Réceptions Privées",
    summary:
      "Une approche documentaire élégante et discrète pour immortaliser vos journées d'exception en photo et en vidéo.",
    items: [
      makeItem(
        "Mariage",
        "reportage-photo-mariage",
        "Reportage Photo Mariage",
        "Accompagnement des préparatifs jusqu'à la soirée, dans une esthétique éditoriale mêlant émotion spontanée et noir et blanc intemporel.",
        [
          "Préparatifs, cérémonies, cocktail, portraits de couple et soirée",
          "Galerie privée en ligne sécurisée pour les mariés et invités",
          "Traitement homogène couleur naturelle & noir et blanc contrasté",
        ],
        ["Galerie Privée HD", "Noir & Blanc & Couleur", "Accompagnement Journée"]
      ),
      makeItem(
        "Mariage",
        "film-mariage-cinema",
        "Film de Mariage Cinématographique",
        "Un film sensible et authentique retraçant les discours, les regards et l'atmosphère de votre union avec une finition cinématographique.",
        [
          "Captation discrète 4K + enregistrement propre des vœux et discours",
          "Teaser court sous quelques jours + film principal monté avec soin",
          "Bande-son musicale licenciée et étalonnage soigné",
        ],
        ["Film 4K", "Teaser Réseaux", "Audio Haute Qualité"]
      ),
      makeItem(
        "Mariage",
        "seance-couple-domaine",
        "Séance Couple & Engagement (ou Équestre)",
        "Séance photo ou vidéo en extérieur, dans un domaine ou avec vos chevaux, pour célébrer votre histoire avant ou après le mariage.",
        [
          "Repérage d'un lieu en accord avec votre univers",
          "Direction naturelle pour des images spontanées et élégantes",
          "Série complète livrée en haute définition",
        ],
        ["Séance Privée", "Extérieur / Haras", "HD Téléchargeable"]
      ),
    ],
  },
  {
    id: "sports-collectifs",
    label: "Sports Collectifs & Compétitions",
    summary:
      "Captation d'action haute intensité pour les clubs, fédérations et tournois (hockey, horse-ball, compétitions indoor et outdoor).",
    items: [
      makeItem(
        "Sports Collectifs",
        "hockey-glace-roller",
        "Hockey (Glace / Roller Hockey)",
        "Immersion au plus près de la balustrade pour saisir la vitesse de patinage, les duels, les arrêts décisifs et la ferveur des tribunes.",
        [
          "Maîtrise des éclairages indoor et vitesses d'obturation rapides",
          "Couverture des matchs, portraits d'équipe et moments de vestiaire",
          "Pack visuels pour communication club et partenaires",
        ],
        ["Photo Action", "Aftermovie Match", "Pack Club"]
      ),
      makeItem(
        "Sports Collectifs",
        "tournois-horse-ball",
        "Tournois & Championnats de Horse-Ball",
        "Couverture photo et vidéo complète de vos journées de championnat : matchs, finales, portraits d'équipes et remises de médailles.",
        [
          "Suivi de plusieurs terrains ou d'une équipe dédiée",
          "Livraison rapide des meilleurs temps forts pour les réseaux",
          "Mise en valeur des partenaires du tournoi",
        ],
        ["Reportage Tournoi", "Reels Temps Forts", "HD Presse"]
      ),
      makeItem(
        "Sports Collectifs",
        "media-day-club",
        "Media Day & Identité de Club",
        "Journée dédiée à la création des portraits officiels, photos d'équipe et capsules vidéo de présentation pour lancer votre saison.",
        [
          "Studio mobile installé directement dans votre enceinte sportive",
          "Portraits individuels contrastés et visuels de présentation",
          "Assets prêts pour billetterie, réseaux et affiches de match",
        ],
        ["Studio Mobile", "Portraits Joueurs", "Kit Saison"]
      ),
    ],
  },
] as const;

export const ALL_ALLOWED_SUBJECTS: readonly string[] = [
  DEFAULT_CONTACT_SUBJECT,
  ...PRESTATION_CATEGORIES.flatMap((cat) => cat.items.map((item) => item.subject)),
];
