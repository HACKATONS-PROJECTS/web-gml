// Types partagés de l'API Django.

/** Pagination DRF (PageNumberPagination, PAGE_SIZE = 20). */
export type Paginated<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

/** Utilisateur courant : GET /api/accounts/users/me/ (UserDetailSerializer). */
export type Me = {
  id_utilisateur: string;
  email: string;
  nom: string;
  prenom: string;
  fonction: string;
  statut: string;
  photo_profil: string | null;
  roles: unknown[];
  numero_de_telephone: string;
  sites: string[];
  departements: string[];
  sites_ids?: string[];
  departements_ids?: string[];
  site_id?: string | null;
  departement_id?: string | null;
  is_active: boolean;
  is_staff: boolean;
  derniere_connexion: string | null;
  sites_details?: Array<{ id_site: string; nom: string; role: string }>;
  /** Codes de permission effectifs (tous les codes pour un administrateur). */
  permission_codes: string[];
};

/** Utilisateur dans l'annuaire (UserListSerializer). */
export type UserListItem = {
  id_utilisateur: string;
  email: string;
  nom: string;
  prenom: string;
  fonction?: string;
  photo_profil?: string | null;
  is_active?: boolean;
};

/** Coordonnées GPS d'un site. */
export type Localisation = {
  id_location?: string;
  longitude: string;
  latitude: string;
};

/** Département rattaché à un site (organization/departements). */
export type Departement = {
  id_departement: string;
  nom: string;
  description: string;
  site: string;
  site_nom?: string;
};

export type DepartementInput = {
  nom: string;
  description?: string;
  site: string;
};

export type DepartementFilters = {
  site?: string;
  search?: string;
};

/** Association utilisateur ↔ site (organization/affiliations). */
export type Affiliation = {
  id: number;
  site: string;
  site_nom?: string;
  utilisateur: number;
  utilisateur_email: string;
  utilisateur_nom_complet: string;
  role: "responsable" | "visiteur" | "autre" | string;
  date_affiliation: string;
};

/** Type de site (aligné sur models.py TYPE_SITE_CHOICES). */
export type TypeSiteChoice = "siege" | "studio" | "agence" | "zone_intervention" | "autre";

/** Site de l'entreprise (organization/sites). */
export type Site = {
  id_site: string;
  nom: string;
  type_site: TypeSiteChoice | string;
  est_siege: boolean;
  role?: string;
  description?: string;
  adresse?: string;
  horaires_ouverture?: string;
  localisation?: Localisation | null;
  nombre_departements?: number;
  departements?: Departement[];
};

export type SiteInput = {
  nom: string;
  type_site?: TypeSiteChoice | string;
  role?: string;
  description?: string;
  adresse?: string;
  est_siege?: boolean;
  horaires_ouverture?: string;
  /** Absente = inchangée ; `null` = aucune coordonnée (efface celles du site en modification). */
  localisation?: {
    longitude: string;
    latitude: string;
  } | null;
};

export type SiteFilters = {
  type_site?: string;
  est_siege?: boolean;
  search?: string;
  ordering?: string;
};

/** Client d'un projet ou d'une mission (projects/clients). */
export type Client = {
  id_client: string;
  nom: string;
  email?: string;
  telephone?: string;
  entreprise?: string;
  adresse?: string;
};

/** Membre d'une équipe de mission (projects/missions/{id}/team). */
export type MissionTeamMember = {
  id_affectation: string;
  utilisateur: string | number;
  utilisateur_nom: string;
  utilisateur_email: string;
  role: "responsable" | "photographe" | "videaste" | "assistant" | "regisseur" | "autre" | string;
  date_affectation: string;
};

/** Équipement réservé pour une mission. */
export type MissionEquipementReserve = {
  id_reservation: string;
  id_equipement: string;
  nom: string;
  reference: string;
  categorie_nom: string;
  statut: string;
};

/** Statut d'avancement d'une mission. */
export type MissionStatut = "a_venir" | "en_cours" | "captation_terminee" | "post_production" | "livree" | "annulee";

/** Type de prestation d'une mission. */
export type TypePrestationChoice = "photo" | "video" | "evenementiel" | "immobilier" | "autre";

/** Mission (projects/missions, MissionListSerializer). */
export type Mission = {
  id_mission: string;
  reference: string;
  titre: string;
  statut: MissionStatut;
  type_prestation: TypePrestationChoice | string;
  projet?: string | null;
  projet_nom?: string | null;
  site?: string | null;
  site_nom?: string | null;
  departement?: string | null;
  departement_nom?: string | null;
  client?: string | null;
  client_nom?: string | null;
  responsable?: string | number | null;
  responsable_nom?: string | null;
  date_debut?: string | null;
  date_fin?: string | null;
  localisation?: {
    latitude: string;
    longitude: string;
  } | null;
};

/** Détail complet d'une mission (projects/missions/{id}, MissionDetailSerializer). */
export type MissionDetail = Mission & {
  adresse?: string;
  indications_acces?: string;
  date_depart?: string | null;
  date_installation?: string | null;
  consignes?: string;
  livrables_attendus?: string;
  materiel_reserve?: string;
  compte_rendu?: string;
  incidents?: string;
  equipe?: MissionTeamMember[];
  equipements_reserves?: MissionEquipementReserve[];
  date_creation?: string;
  date_mise_a_jour?: string;
};

/** Données pour créer ou modifier une mission. */
export type MissionInput = {
  titre: string;
  reference?: string;
  type_prestation?: string;
  statut?: MissionStatut;
  projet?: string | null;
  site?: string | null;
  departement?: string | null;
  client?: string | null;
  adresse?: string;
  indications_acces?: string;
  latitude?: string | null;
  longitude?: string | null;
  responsable?: string | number | null;
  date_depart?: string | null;
  date_installation?: string | null;
  date_debut?: string | null;
  date_fin?: string | null;
  consignes?: string;
  livrables_attendus?: string;
  materiel_reserve?: string;
  compte_rendu?: string;
  incidents?: string;
  equipements_ids?: string[];
  equipe?: Array<{ utilisateur: string | number; role: string }>;
};

/** Données de transition rapide de statut. */
export type MissionStatusInput = {
  statut: MissionStatut;
  compte_rendu?: string;
  incidents?: string;
};

export type MissionFilters = {
  statut?: MissionStatut | "";
  type_prestation?: string;
  site?: string;
  departement?: string;
  client?: string;
  search?: string;
  ordering?: string;
};
