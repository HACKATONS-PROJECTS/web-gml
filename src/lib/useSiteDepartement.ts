"use client";
import { useMemo, useState } from "react";
import { useDepartements, useMe, useSites } from "@/lib/queries";

/**
 * Choix couplé site + département des formulaires (documents, activités, suggestions).
 * - les départements proposés sont ceux du site choisi ;
 * - choisir un département d'abord fixe son site ;
 * - sans choix, le site proposé est celui de l'utilisateur s'il n'en a qu'un.
 */
export function useSiteDepartement(initial?: { site?: string | null; departement?: string | null }) {
  const { data: me } = useMe();
  const sites = useSites();
  const departements = useDepartements();
  // null = pas encore choisi : on retombe sur le site du département ou celui de l'utilisateur
  const [chosenSite, setChosenSite] = useState<string | null>(initial?.site ?? null);
  const [departement, setDept] = useState(initial?.departement ?? "");

  const deptById = useMemo(() => new Map((departements.data ?? []).map((d) => [d.id_departement, d])), [departements.data]);
  const mySites = me?.sites_details ?? [];
  const site = chosenSite ?? (deptById.get(departement)?.site || (mySites.length === 1 ? mySites[0].id_site : ""));

  const setSite = (id: string) => {
    setChosenSite(id);
    if (id && departement && deptById.get(departement)?.site !== id) setDept("");
  };
  const setDepartement = (id: string) => {
    setDept(id);
    const deptSite = deptById.get(id)?.site;
    if (deptSite) setChosenSite(deptSite);
  };

  const siteOptions = (sites.data ?? []).map((s) => ({ value: s.id_site, label: s.nom }));
  const deptOptions = (departements.data ?? [])
    .filter((d) => !site || d.site === site)
    .map((d) => ({ value: d.id_departement, label: d.nom, sublabel: site ? undefined : d.site_nom }));

  return { site, departement, setSite, setDepartement, siteOptions, deptOptions };
}
