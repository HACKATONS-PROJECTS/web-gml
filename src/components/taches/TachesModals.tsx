"use client";
import { tr } from "@/lib/i18n-core";
import { useMemo } from "react";
import { ClipboardList } from "lucide-react";
import Modal from "@/components/admin/Modal";
import QueryBoundary from "@/components/QueryBoundary";
import { candidatsMission } from "@/components/missions/MissionPanel";
import type { ApiProjetItem } from "@/lib/api/projects";
import { can } from "@/lib/permissions";
import { useDirectory, useFieldMission, useMe } from "@/lib/queries";
import TachesBoard, { type Candidat } from "./TachesBoard";

/** Administration des missions : tâches d'une mission (création, affectation, suivi, validation). */
export function MissionTachesModal({ missionId, onClose }: { missionId: string | null; onClose: () => void }) {
  const { data: me } = useMe();
  const q = useFieldMission(missionId);
  return (
    <Modal
      open={!!missionId}
      onClose={onClose}
      size="lg"
      title={tr("tasks.missionTasks")}
      subtitle={q.data ? `${q.data.reference} · ${q.data.titre}` : undefined}
      icon={<ClipboardList size={18} />}
    >
      <QueryBoundary query={q}>
        {(d) => (
          <TachesBoard
            mission={d.id_mission}
            candidats={candidatsMission(d)}
            peutCreer={Boolean(me && (me.id_utilisateur === d.responsable || can(me, "projects.task")))}
          />
        )}
      </QueryBoundary>
    </Modal>
  );
}

/** Administration des projets : tâches rattachées directement au projet. */
export function ProjetTachesModal({ projet, onClose }: { projet: ApiProjetItem | null; onClose: () => void }) {
  const { data: me } = useMe();
  const dir = useDirectory();

  // Personnes affiliées à un site du projet (ou tout l'annuaire si le projet n'a pas de site), plus le responsable
  const candidats = useMemo<Candidat[]>(() => {
    if (!projet) return [];
    const sites = new Set(projet.sites);
    return (dir.data ?? [])
      .filter((u) => u.id_utilisateur === projet.responsable || !sites.size || (u.sites_ids ?? []).some((s) => sites.has(s)))
      .map((u) => ({ id: u.id_utilisateur, nom: `${u.prenom} ${u.nom}`.trim(), detail: u.fonction || u.email }));
  }, [dir.data, projet]);

  return (
    <Modal
      open={!!projet}
      onClose={onClose}
      size="lg"
      title={tr("tasks.projectTasks")}
      subtitle={projet?.nom}
      icon={<ClipboardList size={18} />}
    >
      {projet && (
        <TachesBoard
          projet={projet.id_projet}
          candidats={candidats}
          peutCreer={Boolean(me && (me.id_utilisateur === projet.responsable || can(me, "projects.task")))}
        />
      )}
    </Modal>
  );
}
