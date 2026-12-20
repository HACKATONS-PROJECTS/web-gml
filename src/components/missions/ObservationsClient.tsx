"use client";
import { tr } from "@/lib/i18n-core";
import { useState } from "react";
import { CheckCircle2, Clock, Loader2, MessageSquareQuote, Trash2 } from "lucide-react";
import ConfirmModal from "@/components/admin/ConfirmModal";
import Modal from "@/components/admin/Modal";
import QueryBoundary from "@/components/QueryBoundary";
import SearchableSelect from "@/components/SearchableSelect";
import type { ObservationClient } from "@/lib/api/projects";
import { getErrorMessage } from "@/lib/api/client";
import { fmtMissionTime } from "@/lib/missions";
import { can } from "@/lib/permissions";
import { useClients, useCreateObservation, useDeleteObservation, useFieldMission, useMe, useObservations, useValidateObservation } from "@/lib/queries";

interface MissionRef {
  id_mission: string;
  client: string | null;
  client_nom: string | null;
}

/**
 * Avis / observations des clients sur une mission.
 * Lecture : clients.view · dépôt et suppression : clients.manage · « traitée » : projects.validate.
 * L'API reste l'autorité (règle de site comprise) ; ces droits ne servent qu'à masquer les boutons.
 */
export default function ObservationsClient({ mission, inModal = false }: { mission: MissionRef; inModal?: boolean }) {
  const { data: me } = useMe();
  const peutLire = can(me, "clients.view");
  const peutDeposer = can(me, "clients.manage");
  const peutValider = can(me, "projects.validate");
  const q = useObservations({ mission: mission.id_mission }, peutLire);
  const [formOuvert, setFormOuvert] = useState(false);
  const [aSupprimer, setASupprimer] = useState<ObservationClient | null>(null);
  const supprimer = useDeleteObservation();

  if (!peutLire) return null;
  const aTraiter = q.data?.filter((o) => !o.validee).length ?? 0;

  return (
    <section className="space-y-3" aria-labelledby={`obs-${mission.id_mission}`}>
      <div className="flex items-center justify-between gap-2">
        <h3 id={`obs-${mission.id_mission}`} className="flex items-center gap-2 text-sm font-semibold text-ink">
          {/* Dans la fenêtre, son titre suffit : on garde le compteur */}
          <span className={inModal ? "sr-only" : "flex items-center gap-2"}><MessageSquareQuote size={16} aria-hidden /> {tr("missions.obs.title")}</span>
          {aTraiter > 0 && <span className="text-xs font-normal text-soft">{tr("missions.obs.toProcessCount", { count: aTraiter })}</span>}
        </h3>
        {peutDeposer && !formOuvert && (
          <button type="button" className="btn !min-h-9 !w-auto !px-3" onClick={() => setFormOuvert(true)}>
            {tr("missions.obs.record")}
          </button>
        )}
      </div>

      {formOuvert && <ObservationForm mission={mission} onDone={() => setFormOuvert(false)} />}

      <QueryBoundary query={q}>
        {(items) =>
          items.length ? (
            <ul className="space-y-2">
              {items.map((o) => (
                <ObservationRow
                  key={o.id_observation}
                  o={o}
                  peutValider={peutValider}
                  peutSupprimer={peutDeposer}
                  onSupprimer={() => setASupprimer(o)}
                />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-soft">{tr("missions.obs.empty")}</p>
          )
        }
      </QueryBoundary>

      <ConfirmModal
        open={!!aSupprimer}
        onClose={() => setASupprimer(null)}
        onConfirm={() => (aSupprimer ? supprimer.mutateAsync(aSupprimer.id_observation) : undefined)}
        title={tr("missions.obs.deleteTitle")}
        message={tr("missions.obs.deleteMessage")}
        confirmLabel={tr("common.delete")}
      />
    </section>
  );
}

function ObservationRow({ o, peutValider, peutSupprimer, onSupprimer }: {
  o: ObservationClient;
  peutValider: boolean;
  peutSupprimer: boolean;
  onSupprimer: () => void;
}) {
  const valider = useValidateObservation();
  return (
    <li className="rounded-xl border border-line bg-white p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-ink">{o.client_nom ?? tr("missions.panel.client")}</span>
        {o.validee ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200">
            <CheckCircle2 size={12} aria-hidden /> {o.date_traitement ? tr("missions.obs.processedOn", { date: fmtMissionTime(o.date_traitement) }) : tr("missions.obs.processed")}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-amber-200">
            <Clock size={12} aria-hidden /> {tr("missions.obs.toProcess")}
          </span>
        )}
      </div>
      <p className="mt-1.5 whitespace-pre-line text-[15px] leading-relaxed text-ink">{o.contenu}</p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-soft">{tr("missions.obs.receivedOn", { date: fmtMissionTime(o.date_observation) })}</span>
        <div className="flex gap-2">
          {peutValider && !o.validee && (
            <button type="button" className="btn-ghost !min-h-8 !w-auto !px-3 !text-xs" disabled={valider.isPending} onClick={() => valider.mutate(o.id_observation)}>
              {valider.isPending ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <CheckCircle2 size={14} aria-hidden />} {tr("missions.obs.markProcessed")}
            </button>
          )}
          {peutSupprimer && (
            <button type="button" className="btn-ghost !min-h-8 !w-auto !px-2 !text-xs text-urgent" onClick={onSupprimer} aria-label={tr("missions.obs.deleteThis")}>
              <Trash2 size={14} aria-hidden />
            </button>
          )}
        </div>
      </div>
      {valider.isError && <p role="alert" className="mt-2 rounded-lg bg-red-50 p-2 text-sm text-urgent ring-1 ring-red-200">{getErrorMessage(valider.error)}</p>}
    </li>
  );
}

function ObservationForm({ mission, onDone }: { mission: MissionRef; onDone: () => void }) {
  const [contenu, setContenu] = useState("");
  const [client, setClient] = useState("");
  const create = useCreateObservation();
  // Sans client sur la mission, l'API demande de préciser l'émetteur.
  const clientsQ = useClients(!mission.client);
  const options = (clientsQ.data ?? []).map((c) => ({ value: c.id_client, label: c.nom }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    create.mutate(
      { mission: mission.id_mission, contenu, ...(mission.client ? {} : { client }) },
      { onSuccess: onDone },
    );
  };

  return (
    <form onSubmit={submit} className="space-y-3 border-b border-line pb-4">
      {mission.client ? (
        <p className="text-sm text-soft">{tr("missions.obs.from")} <span className="font-medium text-ink">{mission.client_nom ?? tr("missions.obs.missionClient")}</span></p>
      ) : (
        <SearchableSelect
          id={`obs-client-${mission.id_mission}`}
          label={tr("missions.obs.issuer")}
          options={options}
          value={client}
          onChange={(v: string) => setClient(v)}
          placeholder={clientsQ.isPending ? tr("missions.obs.loadingClients") : tr("missions.obs.chooseClient")}
          searchPlaceholder={tr("missions.obs.searchClient")}
          emptyMessage={tr("missions.obs.noClients")}
          required
        />
      )}
      <label className="block text-sm font-medium text-ink">
        {tr("missions.obs.feedback")}
        <textarea
          className="field mt-1 min-h-24"
          value={contenu}
          onChange={(e) => setContenu(e.target.value)}
          required
          placeholder={tr("missions.obs.feedbackPlaceholder")}
        />
      </label>
      {create.isError && <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm text-urgent ring-1 ring-red-200">{getErrorMessage(create.error)}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-ghost !w-auto" onClick={onDone}>{tr("common.cancel")}</button>
        <button type="submit" className="btn !w-auto" disabled={create.isPending || !contenu.trim() || (!mission.client && !client)}>
          {create.isPending && <Loader2 size={16} className="animate-spin" aria-hidden />} {tr("missions.obs.save")}
        </button>
      </div>
    </form>
  );
}

/** Administration des missions : avis du client dans une fenêtre. */
export function MissionObservationsModal({ missionId, onClose }: { missionId: string | null; onClose: () => void }) {
  const q = useFieldMission(missionId);
  return (
    <Modal
      open={!!missionId}
      onClose={onClose}
      size="md"
      title={tr("missions.obs.title")}
      subtitle={q.data ? `${q.data.reference} · ${q.data.titre}` : undefined}
      icon={<MessageSquareQuote size={18} />}
    >
      <QueryBoundary query={q}>{(d) => <ObservationsClient mission={d} inModal />}</QueryBoundary>
    </Modal>
  );
}
