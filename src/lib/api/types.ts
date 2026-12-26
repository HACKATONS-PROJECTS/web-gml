// ── Contenus de l'accueil (forme exposée par contentApi, construite depuis les vraies données de l'API) ──
export type Status = "a_venir" | "en_cours" | "terminee";
export type Priority = "info" | "important" | "urgent";
export type EventKind = "reunion" | "mission" | "formation" | "publication" | "autre";
export type News = { id: number; uuid?: string; title: string; meta: string; tag: string; version: number; priority: Priority };
export type EventItem = { id: string; title: string; day: string; month: string; time: string; place: string; kind: EventKind };
export type Mission = { id: number; title: string; info: string; team: string; status: Status };

// ── Module accounts (formes exactes renvoyées par l'API Django) ──
export type Paginated<T> = { count: number; next: string | null; previous: string | null; results: T[] };

export type UserStatut = "actif" | "inactif" | "suspendu" | "conge";
export type UserSexe = "" | "M" | "F" | "A";
export type UserStatutMatrimonial = "celibataire" | "marie" | "divorce" | "veuf" | "union_libre" | "non_renseigne";
export type UserGroupeSanguin = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-" | "inconnu";
export type UserTailleVetement = "XS" | "S" | "M" | "L" | "XL" | "XXL" | "non_renseigne";
export type UserTypeContrat = "cdi" | "cdd" | "stage" | "freelance" | "interim" | "apprentissage" | "non_renseigne";
export type RoleLight = { id_role: string; designation: string };

export type UserListItem = {
  id_utilisateur: string;
  email: string;
  nom: string;
  prenom: string;
  fonction: string;
  statut: UserStatut;
  photo_profil: string | null;
  roles: RoleLight[];
  date_joined: string;
  numero_de_telephone?: string;
  sites?: string[];
  departements?: string[];
  sites_ids?: string[];
  departements_ids?: string[];
  site_id?: string | null;
  departement_id?: string | null;
  sexe?: "" | "M" | "F" | "A";
  competences?: string;
  bio?: string;
};

export type UserDetail = UserListItem & {
  sexe: "" | "M" | "F" | "A";
  date_de_naissance?: string | null;
  nationalite?: string;
  statut_matrimonial?: UserStatutMatrimonial;
  nombre_enfants?: number;
  groupe_sanguin?: UserGroupeSanguin;
  allergies_conditions?: string;
  contact_urgence_nom?: string;
  contact_urgence_relation?: string;
  contact_urgence_telephone?: string;
  adresse_complete?: string;
  taille_vetement?: UserTailleVetement;
  formation_diplomes?: string;
  langues_parlees?: string;
  numero_cnps?: string | null;
  date_embauche?: string | null;
  type_contrat?: UserTypeContrat;
  date_fin_contrat?: string | null;
  numero_de_telephone: string;
  competences: string;
  bio: string;
  superieur: string | null;
  superieur_nom?: string | null;
  is_active: boolean;
  is_staff: boolean;
  derniere_connexion: string | null;
  sites: string[];
  departements: string[];
  sites_ids?: string[];
  departements_ids?: string[];
  site_id?: string | null;
  departement_id?: string | null;
  sites_details?: Array<{ id_site: string; nom: string; role: string }>;
  departements_details?: Array<{ id_departement: string; nom: string; site_id?: string; site_nom?: string; role: string }>;
  permission_codes: string[];
};

export type UserCreateInput = {
  email: string;
  nom: string;
  prenom: string;
  password: string;
  password_confirm: string;
  fonction?: string;
  numero_de_telephone?: string;
  sexe?: UserSexe;
  date_de_naissance?: string | null;
  nationalite?: string;
  statut_matrimonial?: UserStatutMatrimonial;
  nombre_enfants?: number;
  groupe_sanguin?: UserGroupeSanguin;
  allergies_conditions?: string;
  contact_urgence_nom?: string;
  contact_urgence_relation?: string;
  contact_urgence_telephone?: string;
  adresse_complete?: string;
  taille_vetement?: UserTailleVetement;
  formation_diplomes?: string;
  langues_parlees?: string;
  numero_cnps?: string | null;
  date_embauche?: string | null;
  type_contrat?: UserTypeContrat;
  date_fin_contrat?: string | null;
  competences?: string;
  bio?: string;
  statut?: UserStatut;
  superieur?: string | null;
  site?: string | null;
  departement?: string | null;
  sites?: string[];
  departements?: string[];
  photo_profil?: File | string | null;
};
export type UserEditInput = {
  email: string;
  nom: string;
  prenom: string;
  fonction: string;
  numero_de_telephone: string;
  sexe?: '' | 'M' | 'F' | 'A';
  date_de_naissance?: string | null;
  nationalite?: string;
  statut_matrimonial?: UserStatutMatrimonial;
  nombre_enfants?: number;
  groupe_sanguin?: UserGroupeSanguin;
  allergies_conditions?: string;
  contact_urgence_nom?: string;
  contact_urgence_relation?: string;
  contact_urgence_telephone?: string;
  adresse_complete?: string;
  taille_vetement?: UserTailleVetement;
  formation_diplomes?: string;
  langues_parlees?: string;
  numero_cnps?: string | null;
  date_embauche?: string | null;
  type_contrat?: UserTypeContrat;
  date_fin_contrat?: string | null;
  competences?: string;
  bio?: string;
  statut?: UserStatut;
  superieur?: string | null;
  site?: string | null;
  departement?: string | null;
  sites?: string[];
  departements?: string[];
  photo_profil?: File | string | null;
};
export type UsersQuery = { page: number; search?: string; statut?: UserStatut | "" };
export type ChangePasswordInput = { old_password: string; new_password: string; confirm_password: string };

export type Permission = { id_permission: number | null; code: string; description: string; module: string };
export type PermissionModule = { module: string; permissions: Permission[]; count: number };
export type Role = { id_role: string; designation: string; description: string; permissions: Permission[]; nb_utilisateurs: number };
export type RoleInput = { designation: string; description: string };

// ── Notifications ──
export type NotifType = "info" | "mission" | "publication" | "document" | "evenement" | "badge" | "suggestion" | "systeme";
export type NotifPriority = "info" | "important" | "urgent";
export type AppNotification = {
  id_notification: number;
  type: NotifType;
  titre: string;
  contenu: string;
  priorite: NotifPriority;
  lu: boolean;
  date_creation: string;
  date_lecture: string | null;
  source_type: string;
  source_id: string;
};

// ── Organisation (Sites & Départements) ──
export type DepartementItem = {
  id_departement: string;
  nom: string;
  description: string;
  site: string | null;
  site_nom?: string;
};

export type AppartenanceItem = {
  id: number;
  utilisateur: string;
  departement: string;
  departement_nom: string;
  role: "responsable" | "membre" | "stagiaire";
};

export type SiteItem = {
  id_site: string;
  nom: string;
  type_site: string;
  role?: string;
  description?: string;
  est_siege: boolean;
  adresse: string;
  horaires_ouverture?: string;
  nombre_departements?: number;
  localisation?: { id_location?: string; latitude: string; longitude: string } | null;
};
