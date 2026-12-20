"use client";
import QueryBoundary from "@/components/QueryBoundary";
import { TacheCard } from "@/components/taches/TacheParts";
import { trierTaches } from "@/components/taches/TachesBoard";
import { useTaches } from "@/lib/queries";
import { useTranslation } from "@/lib/i18n";
import Section from "./Section";

/** Mes tâches en cours (« J'ai terminé ») et, pour un chef de mission, les tâches qui attendent sa validation. */
export default function HomeTasks() {
  const mes = useTaches({ mes_taches: true });
  const aValider = useTaches({ a_valider_par_moi: true });
  const { t } = useTranslation();
  const enAttente = aValider.data ?? [];

  return (
    <Section title={t("home.myTasks", "Mes tâches")} href="/carte-missions" linkLabel={t("mobile.missions", "Missions")}>
      <div className="space-y-4 px-2 pb-2">
        {enAttente.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-semibold text-violet-800">{t("home.toValidate", "À valider")} ({enAttente.length})</p>
            {enAttente.map((tache) => <TacheCard key={tache.id_tache} t={tache} showContext />)}
          </div>
        )}
        <QueryBoundary query={mes} empty={t("home.noTasksAssigned", "Aucune tâche ne vous est affectée.")}>
          {(taches) => {
            const actives = trierTaches(taches.filter((task) => task.statut !== "terminee"));
            const recentes = taches.filter((task) => task.statut === "terminee").slice(0, 2);
            return (
              <div className="space-y-2">
                {actives.map((task) => <TacheCard key={task.id_tache} t={task} showContext />)}
                {!actives.length && <p className="py-2 text-sm text-soft">{t("home.allUpToDate", "Tout est à jour : aucune tâche en cours.")}</p>}
                {recentes.map((task) => <TacheCard key={task.id_tache} t={task} showContext />)}
              </div>
            );
          }}
        </QueryBoundary>
      </div>
    </Section>
  );
}
