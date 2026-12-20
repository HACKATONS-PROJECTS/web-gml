"use client";
import type { ReactNode } from "react";
import { ApiError } from "@/lib/materiel/api/client";
import type { EquipementListItem, Maintenance } from "@/lib/materiel/api";
import { tr } from "@/lib/i18n-core";

/** Erreurs DRF par champ (vide si l'erreur n'est pas une ApiError). */
export const fieldErrors = (e: unknown): Record<string, string[]> => (e instanceof ApiError && e.fields) || {};

/** Erreurs non rattachées à un champ affiché (non_field_errors, detail…). */
export function generalError(e: unknown, shown: readonly string[]): string | null {
  if (!e) return null;
  const f = fieldErrors(e);
  const visible = shown.some((k) => f[k]?.length);
  return visible ? null : e instanceof Error ? e.message : tr("materiel.une_erreur_inattendue_est_survenue", "Une erreur inattendue est survenue.");
}

/** « Nom (référence) » pour un sélecteur d'équipement. */
export const equipementLabel = (e: Pick<EquipementListItem, "nom" | "reference">) => (e.reference ? `${e.nom} (${e.reference})` : e.nom);

/** Coût saisi → valeur API (vide = null). */
export const toCout = (v: string): string | null => (v.trim() === "" ? null : v.trim());

/** Coût API → valeur d'<input type="number"> (sans décimales nulles). */
export const fromCout = (v: Maintenance["cout"]): string => (v === null || v === undefined ? "" : String(Number(v)));

/** Une maintenance est modifiable tant qu'elle n'est ni terminée ni annulée. */
export const isEditable = (m: Pick<Maintenance, "statut">) => m.statut === "signale" || m.statut === "en_cours";

/** Ligne libellé / valeur d'une fiche. */
export function InfoRow({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-4">
      <dt className="shrink-0 text-sm text-fg-subtle sm:w-40">{label}</dt>
      <dd className="min-w-0 text-sm text-fg">{children}</dd>
    </div>
  );
}
