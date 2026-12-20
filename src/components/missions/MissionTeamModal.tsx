"use client";
import { tr } from "@/lib/i18n-core";
// Gestion de l'équipe d'une mission existante : ajout, changement de rôle, retrait.
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, UserMinus, UserPlus, Users } from "lucide-react";
import Modal from "@/components/admin/Modal";
import SearchableSelect from "@/components/SearchableSelect";
import { avatarTone, personInitials } from "@/lib/chat-avatar";
import { getErrorMessage } from "@/lib/api/client";
import { MISSION_ROLES, missionsApi, type MissionRole } from "@/lib/api/projects";
import { useDirectory } from "@/lib/queries";

export default function MissionTeamModal({
  mission,
  onClose,
}: {
  mission: { id_mission: string; titre: string; reference?: string } | null;
  onClose: () => void;
}) {
  const id = mission?.id_mission ?? "";
  const qc = useQueryClient();
  const directory = useDirectory();
  const teamQ = useQuery({ queryKey: ["mission-team", id], queryFn: () => missionsApi.team(id), enabled: !!id });

  const [newUser, setNewUser] = useState("");
  const [newRole, setNewRole] = useState<MissionRole>("autre");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  const team = teamQ.data ?? [];
  const candidates = useMemo(() => {
    const inTeam = new Set(team.map((m) => m.utilisateur));
    return (directory.data ?? [])
      .filter((u) => !inTeam.has(u.id_utilisateur) && u.statut !== "inactif")
      .map((u) => ({
        value: u.id_utilisateur,
        label: `${u.prenom} ${u.nom}`.trim() || u.email,
        sublabel: [u.fonction, u.departements?.[0]].filter(Boolean).join(" · "),
      }));
  }, [directory.data, team]);
  const fonction = useMemo(
    () => new Map((directory.data ?? []).map((u) => [u.id_utilisateur, u.fonction])),
    [directory.data],
  );

  const run = async (key: string, action: () => Promise<unknown>) => {
    setBusy(key);
    setError("");
    try {
      await action();
      await qc.invalidateQueries({ queryKey: ["mission-team", id] });
      qc.invalidateQueries({ queryKey: ["field-missions"] });
      qc.invalidateQueries({ queryKey: ["missions"] });
      return true;
    } catch (e) {
      setError(getErrorMessage(e));
      return false;
    } finally {
      setBusy(null);
    }
  };

  const close = () => {
    setNewUser("");
    setNewRole("autre");
    setError("");
    onClose();
  };

  return (
    <Modal
      open={!!mission}
      onClose={close}
      size="md"
      icon={<Users size={18} />}
      title={tr("missions.team.title")}
      subtitle={mission ? [mission.reference, mission.titre].filter(Boolean).join(" · ") : undefined}
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-line bg-paper/50 p-3">
          <p className="mb-2 text-sm font-semibold text-ink">{tr("missions.team.add")}</p>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <SearchableSelect
                id="mission-team-new"
                options={candidates}
                value={newUser}
                onChange={(v: string) => setNewUser(v)}
                placeholder={tr("missions.team.choose")}
                searchPlaceholder={tr("missions.team.search")}
              />
            </div>
            <label className="sr-only" htmlFor="mission-team-new-role">
              {tr("missions.team.role")}
            </label>
            <select
              id="mission-team-new-role"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as MissionRole)}
              className="field sm:w-40"
            >
              {MISSION_ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn justify-center"
              disabled={!newUser || busy === "add"}
              onClick={async () => {
                if (await run("add", () => missionsApi.addMember(id, newUser, newRole))) {
                  setNewUser("");
                  setNewRole("autre");
                }
              }}
            >
              {busy === "add" ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />} {tr("common.add")}
            </button>
          </div>
        </div>

        {error && <p className="text-sm text-urgent">{error}</p>}

        {teamQ.isLoading ? (
          <p className="flex items-center justify-center gap-2 py-6 text-sm text-soft">
            <Loader2 size={15} className="animate-spin" /> {tr("missions.team.loading")}
          </p>
        ) : team.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line py-6 text-center text-sm text-soft">
            {tr("missions.team.empty")}
          </p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
            {team.map((m) => {
              const name = m.utilisateur_nom || tr("missions.team.collaborator");
              return (
                <li key={m.id_affectation} className="flex items-center gap-3 bg-white px-3 py-2.5">
                  <span className={`grid size-9 shrink-0 place-items-center rounded-full text-xs font-bold ${avatarTone(m.utilisateur)}`}>
                    {personInitials(name)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink">{name}</span>
                    {fonction.get(m.utilisateur) && <span className="block truncate text-xs text-soft">{fonction.get(m.utilisateur)}</span>}
                  </span>
                  <label className="sr-only" htmlFor={`role-${m.id_affectation}`}>
                    {tr("missions.team.roleOf", { name })}
                  </label>
                  <select
                    id={`role-${m.id_affectation}`}
                    value={m.role}
                    disabled={busy === m.id_affectation}
                    onChange={(e) => run(m.id_affectation, () => missionsApi.setRole(id, m.id_affectation, e.target.value as MissionRole))}
                    className="field w-36 py-1.5 text-sm"
                  >
                    {MISSION_ROLES.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={busy === `rm-${m.id_affectation}`}
                    onClick={() => run(`rm-${m.id_affectation}`, () => missionsApi.removeMember(id, m.id_affectation))}
                    aria-label={tr("missions.team.remove", { name })}
                    title={tr("missions.team.removeShort")}
                    className="grid size-8 shrink-0 place-items-center rounded-lg text-soft transition-colors hover:bg-urgent/10 hover:text-urgent disabled:opacity-50"
                  >
                    {busy === `rm-${m.id_affectation}` ? <Loader2 size={15} className="animate-spin" /> : <UserMinus size={16} />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <p className="text-xs leading-relaxed text-soft">
          {tr("missions.team.footnote")}
        </p>
      </div>
    </Modal>
  );
}
