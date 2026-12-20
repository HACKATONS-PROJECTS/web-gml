import type { Role } from "./roles";

// TODO: remplacer par la vraie session (cookie httpOnly décodé côté serveur, fourni par l'API FastAPI).
// Pour prévisualiser la vue d'un employé, mettre role: "personnel".
export const CURRENT_USER: { id: number; name: string; role: Role; department: string } = {
  id: 1,
  name: "Carine Mbarga",
  role: "admin",
  department: "Dokoti Studio",
};
