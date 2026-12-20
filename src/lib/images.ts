import { tr } from "@/lib/i18n-core";

// Emplacements d'images de l'intranet. Déposez vos fichiers dans /public/images puis renseignez le chemin ci-dessous :
// tant qu'une entrée est vide, un cadre de substitution (avec la taille conseillée) s'affiche à la place.
export const SLOTS = {
  loginHero: { label: "Connexion — visuel principal", ratio: "3 / 4", size: "1200×1600" },
  homeHero: { label: "Accueil — bannière", ratio: "21 / 8", size: "1920×730" },
  galleryA: { label: "Accueil — galerie 1", ratio: "4 / 5", size: "800×1000" },
  galleryB: { label: "Accueil — galerie 2", ratio: "4 / 3", size: "960×720" },
  galleryC: { label: "Accueil — galerie 3", ratio: "4 / 3", size: "960×720" },
  galleryD: { label: "Accueil — galerie 4", ratio: "4 / 5", size: "800×1000" },
  newsFeatured: { label: "Actualité à la une", ratio: "16 / 9", size: "1280×720" },
  newsThumb: { label: "Actualité — vignette", ratio: "4 / 3", size: "480×360" },
  missionCover: { label: "Mission — photo de couverture", ratio: "16 / 9", size: "960×540" },
  banner: { label: "Bandeau de rubrique", ratio: "21 / 6", size: "1680×480" },
} as const;

export type SlotKey = keyof typeof SLOTS;

export const IMAGES: Partial<Record<SlotKey, string>> = {
  // loginHero: "/images/connexion.jpg",
  // homeHero: "/images/hero-drone.jpg", // déposer ici une photo de drone (voir bannière de remplacement bleue)
  // galleryA: "/images/galerie-1.jpg",
  // galleryB: "/images/galerie-2.jpg",
  // galleryC: "/images/galerie-3.jpg",
  // galleryD: "/images/galerie-4.jpg",
  // newsFeatured: "/images/une.jpg",
  // newsThumb: "/images/vignette.jpg",
  // missionCover: "/images/mission.jpg",
  // banner: "/images/bandeau.jpg",
};

/** Vraies photos de l'entreprise (public/images), avec leur texte alternatif. */
export const PHOTOS = {
  team: { src: "/images/1.jpg", get alt() { return tr("labels.photos.team"); }, width: 1280, height: 830 },
  brand: { src: "/images/2.jpg", get alt() { return tr("labels.photos.brand"); }, width: 1128, height: 191 },
  studio: { src: "/images/3.jpg", get alt() { return tr("labels.photos.studio"); }, width: 715, height: 715 },
  photographer: { src: "/images/4.jpg", get alt() { return tr("labels.photos.photographer"); }, width: 715, height: 894 },
} as const;
