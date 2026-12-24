@doc/AGENTS.md
@doc/architecture-decision.md

# CG AUDIOVISUEL — Guide Contextuel & Charte Graphique

Site vitrine, galeries d'événements équestres, vente de photos / éditions limitées et prise de rendez-vous pour **CG Audiovisuel**.

---

## 1. Documentation du Projet

- **Guardrails IA & Anti-AI-Slop :** [doc/AGENTS.md](file:///Users/kyllianjourdan/projet/cgportfolio/doc/AGENTS.md)
- **Décisions d'architecture (ADR) :** [doc/architecture-decision.md](file:///Users/kyllianjourdan/projet/cgportfolio/doc/architecture-decision.md)

---

## 2. Charte Graphique Officielle

### Palette de Couleurs
- **Fonds & Neutres chauds :**
  - `White` (`#FFFFFF`) — cartes, zones éditoriales pures
  - `Swan Wing` (`#F5F3EE`) — fond principal et alternance de sections
  - `Shellstone` (`#D8CFC8`) — bordures fines, séparateurs, surfaces secondaires
  - `Black` (`#000000`) — typographie principale, logo, contrastes forts
- **Accents & Actions :**
  - `Royale Blue` (`#0F234D`) — CTA principaux, boutons d'action
  - `Sapphire` (`#3B5284`) — états hover, liens actifs, accents secondaires
  - `Quicksand` (`#D6BE8A`) — badges premium, éditions limitées, détails subtils

### Typographie
- **Montserrat** (Google Font) :
  - Titres : Bold / SemiBold, interlignage serré (`1.1–1.2`).
  - Sous-titres éditoriaux : Regular / Italic.
  - Corps : Regular / Medium.

### Identité Visuelle & Photographie
- **Logo** : `CG©` en serif blanc sur fond noir rectangulaire, accompagné de `Audiovisuel` (version circulaire ou horizontale).
- **Photographie** : Noir et blanc très contrasté, esthétique éditoriale équestre (concours CSO, dressage, détails de chevaux, élevages).

---

## 3. Architecture des Pages (V1)

- **Accueil (`/`)** :
  - **Hero plein écran (`100vh`)** inspiré de *Studio Poné* : vidéo en boucle plein écran (`autoplay`, `loop`, `muted`, `playsInline`, `object-cover`) avec overlay sombre subtil, titre éditorial, CTA principaux et indicateur de scroll.
  - Dyptique photo N&B éditorial.
  - Prestations photographiques clés (3 blocs).
  - Processus de commande en 3 étapes.
  - Dernières galeries d'événements & Éditions Limitées.
  - CTA final vers `/contact`.
- **Galeries & Vente (`/galeries`)** :
  - Recherche, filtres par discipline/événement, événement mis en avant, grille photo N&B avec lightbox et infos tirage/prix, CTA organisateurs.
- **Réservation & Contact (`/contact`)** :
  - Sélection de prestation, calendrier interactif, créneaux horaires et formulaire de demande de devis/contact.
