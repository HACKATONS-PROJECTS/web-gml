"use client";
import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { Button, buttonClasses, Card, ErrorState, Field, Input, PageHeader, Select, StatusBadge, Textarea, useToast } from "@/components/materiel/ui";
import { getErrorMessage, type MaintenanceType } from "@/lib/materiel/api";
import { useCreateMaintenance, useEquipementsAll } from "@/lib/materiel/queries";
import { options } from "@/lib/materiel/status";
import { equipementLabel, fieldErrors, generalError, toCout } from "./shared";
import { getDateLocale, tr } from "@/lib/i18n-core";

const TYPES = options("maintenanceType");
const FIELDS = ["equipement", "type_maintenance", "description_panne", "cout", "prestataire"] as const;

/** Lit ?equipement=<id> (URL utilisée par la fiche équipement) et remonte le formulaire quand il change. */
export function NewMaintenancePage() {
  const sp = useSearchParams();
  const equipement = sp.get("equipement") ?? "";
  return <NewMaintenanceForm key={equipement} initialEquipement={equipement} />;
}

function NewMaintenanceForm({ initialEquipement }: { initialEquipement: string }) {
  const router = useRouter();
  const toast = useToast();
  const create = useCreateMaintenance();
  const equipements = useEquipementsAll();

  const [equipement, setEquipement] = useState(initialEquipement);
  const [type, setType] = useState<MaintenanceType | "">("curative");
  const [description, setDescription] = useState("");
  const [cout, setCout] = useState("");
  const [prestataire, setPrestataire] = useState("");

  const sorted = useMemo(
    () => [...(equipements.data ?? [])].sort((a, b) => a.nom.localeCompare(b.nom, getDateLocale())),
    [equipements.data],
  );
  const selected = sorted.find((e) => e.id_equipement === equipement);
  const errs = fieldErrors(create.error);
  const general = generalError(create.error, FIELDS);
  const back = initialEquipement ? `/materiel/equipements/${initialEquipement}` : "/materiel/maintenances";

  const reset = () => {
    setEquipement(initialEquipement);
    setType("curative");
    setDescription("");
    setCout("");
    setPrestataire("");
    create.reset();
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!equipement || !type) return;
    create.mutate(
      { equipement, type_maintenance: type, description_panne: description.trim(), cout: toCout(cout), prestataire: prestataire.trim() },
      {
        onSuccess: (m) => {
          toast.success(tr("materiel.maintenance_signalee", "Maintenance signalée"), m.equipement_nom);
          reset(); // la route reste montée (<Activity>) : repartir d'un formulaire vierge
          router.push(`/materiel/maintenances/${m.id_maintenance}`);
        },
        onError: (err) => toast.error(tr("materiel.impossible_d_enregistrer_la", "Impossible d’enregistrer la maintenance"), getErrorMessage(err)),
      },
    );
  };

  return (
    <>
      <PageHeader
        title={tr("materiel.signaler_une_maintenance", "Signaler une maintenance")}
        description={tr("materiel.declarez_une_panne_ou_planifiez_une", "Déclarez une panne ou planifiez une intervention sur un équipement.")}
        back={initialEquipement ? { href: back, label: tr("materiel.fiche_equipement", "Fiche équipement") } : { href: "/materiel/maintenances", label: tr("materiel.maintenances", "Maintenances") }}
      />

      <Card className="max-w-3xl">
        <form onSubmit={submit} className="space-y-5">
          {equipements.isError && (
            <ErrorState message={getErrorMessage(equipements.error)} onRetry={() => equipements.refetch()} retrying={equipements.isFetching} />
          )}

          <Field
            label={tr("materiel.equipement", "Équipement")}
            required
            error={errs.equipement}
            hint={selected ? <>{tr("materiel.etat_actuel", "État actuel :")}{" "}<StatusBadge kind="equipement" value={selected.etat} className="ml-1 align-middle" /></> : undefined}
          >
            <Select
              value={equipement}
              onChange={(e) => setEquipement(e.target.value)}
              placeholder={equipements.isPending ? tr("materiel.chargement_des_equipements", "Chargement des équipements…") : tr("materiel.choisir_un_equipement", "Choisir un équipement")}
              disabled={equipements.isPending}
            >
              {sorted.map((e) => (
                <option key={e.id_equipement} value={e.id_equipement}>
                  {equipementLabel(e)}{e.site_nom ? ` — ${e.site_nom}` : ""}
                </option>
              ))}
              {equipement && equipements.data && !selected && <option value={equipement}>{tr("materiel.equipement_introuvable", "Équipement introuvable")}</option>}
            </Select>
          </Field>

          {selected && (selected.etat === "reserve" || selected.etat === "en_mission") && (
            <p className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning">
              <TriangleAlert size={16} aria-hidden className="mt-0.5 shrink-0" />
              {tr("materiel.cet_equipement_est_actuellement_x_le", { v: selected.etat === "reserve" ? tr("materiel.reserve_2", "réservé") : tr("materiel.en_mission_lc", "en mission") }, "Cet équipement est actuellement {v}. Le démarrage du traitement le passera en maintenance.")}</p>
          )}

          <Field label={tr("materiel.type", "Type")} required error={errs.type_maintenance}>
            <Select value={type} onChange={(e) => setType(e.target.value as MaintenanceType)} options={TYPES} />
          </Field>

          <Field label={tr("materiel.description_de_la_panne_intervention", "Description de la panne / intervention")} error={errs.description_panne} hint={tr("materiel.symptomes_constates_contexte", "Symptômes constatés, contexte, intervention prévue…")}>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={5} />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={tr("materiel.cout_estime_fcfa", "Coût estimé (FCFA)")} error={errs.cout}>
              <Input type="number" inputMode="numeric" min={0} step={1} value={cout} onChange={(e) => setCout(e.target.value)} placeholder={tr("materiel.ex_25000", "ex. 25000")} />
            </Field>
            <Field label={tr("materiel.prestataire", "Prestataire")} error={errs.prestataire} hint={tr("materiel.laisser_vide_si_l_intervention_est", "Laisser vide si l’intervention est interne.")}>
              <Input value={prestataire} onChange={(e) => setPrestataire(e.target.value)} maxLength={150} />
            </Field>
          </div>

          {general && <p role="alert" className="rounded-lg border border-danger/40 bg-danger-soft px-3 py-2 text-sm text-danger">{general}</p>}

          <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-5">
            <Link href={back} className={buttonClasses("secondary", "md")}>{tr("materiel.annuler", "Annuler")}</Link>
            <Button type="submit" loading={create.isPending} disabled={!equipement || !type}>{tr("materiel.signaler", "Signaler")}</Button>
          </div>
        </form>
      </Card>
    </>
  );
}
