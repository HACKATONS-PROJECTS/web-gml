"use client";
import { tr } from "@/lib/i18n-core";
import { MapPin, Star } from "lucide-react";
import type { DepartementItem, UserListItem } from "@/lib/api/types";
import { deptColor, fullName, isDirection } from "@/lib/directory";
import PersonAvatar from "./PersonAvatar";

type Props = {
  staff: UserListItem[];
  departements: DepartementItem[];
  leads: Map<string, Set<string>>;
  onOpen: (u: UserListItem) => void;
};

/** Organigramme : la Direction générale en tête, puis chaque département avec son responsable et son équipe. */
export default function OrgChart({ staff, departements, leads, onOpen }: Props) {
  const members = (dept: string) => staff.filter((u) => u.departements?.includes(dept));
  const isLead = (dept: string, u: UserListItem) => !!leads.get(dept)?.has(u.id_utilisateur);
  const sortLeadsFirst = (dept: string) => (a: UserListItem, b: UserListItem) =>
    Number(isLead(dept, b)) - Number(isLead(dept, a)) || fullName(a).localeCompare(fullName(b));

  const direction = departements.find((d) => isDirection(d.nom));
  const top = direction ? members(direction.nom).sort(sortLeadsFirst(direction.nom)) : [];
  const teams = departements.filter((d) => d !== direction && members(d.nom).length > 0);

  return (
    <div className="space-y-6">
      {/* ── Direction générale ── */}
      {top.length > 0 && (
        <div className="flex flex-col items-center">
          <p className="kicker mb-3">{direction?.nom}</p>
          <div className="flex flex-wrap justify-center gap-3">
            {top.map((u) => (
              <button
                key={u.id_utilisateur}
                type="button"
                onClick={() => onOpen(u)}
                className="flex items-center gap-4 rounded-2xl bg-ink px-5 py-4 text-left shadow-lg transition-transform hover:-translate-y-0.5"
              >
                <PersonAvatar u={u} />
                <span>
                  <span className="block text-lg font-semibold text-white">{fullName(u)}</span>
                  <span className="block text-[15px] text-white/70">{u.fonction}</span>
                </span>
              </button>
            ))}
          </div>
          <span aria-hidden className="mt-4 h-8 w-px bg-line" />
        </div>
      )}

      {/* ── Départements ── */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {teams.map((d) => {
          const color = deptColor(d.nom);
          const people = members(d.nom).sort(sortLeadsFirst(d.nom));
          return (
            <section key={d.id_departement} className="card relative overflow-hidden !p-0">
              <span aria-hidden className={`absolute inset-x-0 top-0 h-1 ${color.bar}`} />
              <header className="flex items-start justify-between gap-3 px-4 pb-2 pt-4">
                <div className="min-w-0">
                  <h3 className="font-display text-base font-semibold text-ink">{d.nom}</h3>
                  {d.site_nom && (
                    <p className="mt-0.5 flex items-center gap-1 text-sm text-soft">
                      <MapPin size={13} aria-hidden /> {d.site_nom}
                    </p>
                  )}
                </div>
                <span className="shrink-0 rounded-full bg-paper px-2.5 py-0.5 text-sm font-semibold text-soft">{people.length}</span>
              </header>
              <ul className="space-y-0.5 px-2 pb-2">
                {people.map((u) => {
                  const lead = isLead(d.nom, u);
                  return (
                    <li key={u.id_utilisateur}>
                      <button
                        type="button"
                        onClick={() => onOpen(u)}
                        className={`flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-paper ${lead ? "bg-amber-50/60" : ""}`}
                      >
                        <PersonAvatar u={u} size="sm" />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5 font-medium text-ink">
                            <span className="truncate">{fullName(u)}</span>
                            {lead && <Star size={13} aria-label={tr("labels.missionRoles.responsable")} className="shrink-0 fill-accent text-accent" />}
                          </span>
                          <span className="block truncate text-sm text-soft">{u.fonction}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
