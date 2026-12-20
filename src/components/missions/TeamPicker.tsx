"use client";
import { tr } from "@/lib/i18n-core";
// Choix des collaborateurs d'une mission et de leur rôle, au moment de la création.
import { X } from "lucide-react";
import SearchableSelect, { type SelectOption } from "@/components/SearchableSelect";
import { avatarTone, personInitials } from "@/lib/chat-avatar";
import { MISSION_ROLES, type MissionRole } from "@/lib/api/projects";

export interface TeamDraftMember {
  utilisateur: string;
  role: MissionRole;
}

/** Le responsable se choisit dans son propre champ : il n'est pas proposé comme rôle ici. */
const ROLES = MISSION_ROLES.filter((r) => r.value !== "responsable");

export default function TeamPicker({
  id,
  people,
  value,
  onChange,
  excludeIds = [],
}: {
  id: string;
  people: SelectOption[];
  value: TeamDraftMember[];
  onChange: (next: TeamDraftMember[]) => void;
  excludeIds?: string[];
}) {
  const options = people.filter((p) => !excludeIds.includes(p.value));
  const byId = new Map(people.map((p) => [p.value, p]));

  const select = (ids: string[]) => {
    const current = new Map(value.map((m) => [m.utilisateur, m]));
    onChange(ids.map((uid) => current.get(uid) ?? { utilisateur: uid, role: "autre" }));
  };

  return (
    <div>
      <SearchableSelect
        id={id}
        label={tr("missions.team.label")}
        multiple
        options={options}
        value={value.map((m) => m.utilisateur)}
        onChange={(ids: string[]) => select(ids)}
        placeholder={tr("missions.team.placeholder")}
        searchPlaceholder={tr("missions.team.search")}
        hint={tr("missions.team.hint")}
        maxDisplayedChips={3}
      />
      {value.length > 0 && (
        <ul className="mt-2 divide-y divide-line overflow-hidden rounded-xl border border-line">
          {value.map((m) => {
            const person = byId.get(m.utilisateur);
            const name = person?.label ?? tr("missions.team.collaborator");
            return (
              <li key={m.utilisateur} className="flex items-center gap-3 bg-white px-3 py-2">
                <span className={`grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold ${avatarTone(m.utilisateur)}`}>
                  {personInitials(name)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">{name}</span>
                  {person?.sublabel && <span className="block truncate text-xs text-soft">{person.sublabel}</span>}
                </span>
                <label className="sr-only" htmlFor={`${id}-role-${m.utilisateur}`}>
                  {tr("missions.team.roleOf", { name })}
                </label>
                <select
                  id={`${id}-role-${m.utilisateur}`}
                  value={m.role}
                  onChange={(e) =>
                    onChange(value.map((x) => (x.utilisateur === m.utilisateur ? { ...x, role: e.target.value as MissionRole } : x)))
                  }
                  className="field w-36 py-1.5 text-sm"
                >
                  {ROLES.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => onChange(value.filter((x) => x.utilisateur !== m.utilisateur))}
                  aria-label={tr("missions.team.remove", { name })}
                  className="grid size-8 shrink-0 place-items-center rounded-lg text-soft transition-colors hover:bg-paper hover:text-ink"
                >
                  <X size={15} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
