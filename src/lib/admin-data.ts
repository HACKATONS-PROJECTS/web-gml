import type { Role } from "./roles";

// Données de démonstration — à remplacer par GET /admin/users (FastAPI).
export type UserStatus = "actif" | "invitation" | "desactive";

export type User = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  jobTitle: string;
  department: string;
  role: Role;
  status: UserStatus;
  lastLogin: string | null; // ISO
  createdAt: string; // ISO (date)
};

export const users: User[] = [
  { id: 1, firstName: "Carine", lastName: "Mbarga", email: "carine.mbarga@dokoti.com", jobTitle: "Photographe", department: "Dokoti Studio", role: "admin", status: "actif", lastLogin: "2026-10-24T08:40:00", createdAt: "2026-09-01" },
  { id: 2, firstName: "Orphée", lastName: "Noubissi", email: "orphee.noubissi@dokoti.com", jobTitle: "Directeur Général", department: "Direction Générale", role: "direction", status: "actif", lastLogin: "2026-10-23T17:05:00", createdAt: "2026-09-01" },
  { id: 3, firstName: "Élodie", lastName: "Mamba", email: "elodie.mamba@dokoti.com", jobTitle: "Responsable RH", department: "RH", role: "rh", status: "actif", lastLogin: "2026-10-24T07:55:00", createdAt: "2026-09-02" },
  { id: 4, firstName: "Nadège", lastName: "Fotso", email: "nadege.fotso@dokoti.com", jobTitle: "Chargée de Communication", department: "Marketing", role: "com", status: "actif", lastLogin: "2026-10-22T14:20:00", createdAt: "2026-09-02" },
  { id: 5, firstName: "Armand", lastName: "Bissa", email: "armand.bissa@dokoti.com", jobTitle: "Responsable Technique Vidéo", department: "Dokoti Studio", role: "responsable", status: "actif", lastLogin: "2026-10-21T09:10:00", createdAt: "2026-09-03" },
  { id: 6, firstName: "Sandrine", lastName: "Ewane", email: "sandrine.ewane@dokoti.com", jobTitle: "Photographe senior", department: "Dokoti IMMO", role: "personnel", status: "actif", lastLogin: "2026-10-20T16:45:00", createdAt: "2026-09-10" },
  { id: 7, firstName: "Yannick", lastName: "Talla", email: "yannick.talla@dokoti.com", jobTitle: "Assistant opérateur", department: "Dokoti IMMO", role: "personnel", status: "invitation", lastLogin: null, createdAt: "2026-10-22" },
  { id: 8, firstName: "Christelle", lastName: "Nomo", email: "christelle.nomo@dokoti.com", jobTitle: "Monteuse", department: "Dokoti Events", role: "personnel", status: "desactive", lastLogin: "2026-09-30T11:00:00", createdAt: "2026-09-10" },
];

// Format fixe (jj/mm/aaaa) : évite les écarts d'hydratation liés à la locale/fuseau du serveur.
export const fmtDate = (iso: string | null) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "Jamais");
