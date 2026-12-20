"use client";
import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, CalendarPlus, PackageSearch } from "lucide-react";
import {
  Button, Card, EmptyState, ErrorState, Field, Input, PageHeader, Select, Skeleton, Textarea, buttonClasses, useToast,
} from "@/components/materiel/ui";
import { ApiError, getErrorMessage } from "@/lib/materiel/api";
import { fmtDateTime, localInputToIso } from "@/lib/materiel/format";
import { useCreateReservation, useEquipementsDisponibles, useMissions, usePermissions } from "@/lib/materiel/queries";
import { tr } from "@/lib/i18n-core";

type Values = { equipement: string; date_debut: string; date_fin: string; mission: string; motif: string };
type Errors = Partial<Record<keyof Values | "non_field_errors", string | string[]>>;

const EMPTY: Values = { equipement: "", date_debut: "", date_fin: "", mission: "", motif: "" };

function validate(v: Values): Errors {
  const e: Errors = {};
  if (!v.equipement) e.equipement = tr("materiel.choisissez_un_equipement", "Choisissez un équipement.");
  const debut = v.date_debut ? new Date(v.date_debut) : null;
  const fin = v.date_fin ? new Date(v.date_fin) : null;
  if (!debut) e.date_debut = tr("materiel.indiquez_la_date_de_debut", "Indiquez la date de début.");
  else if (debut.getTime() <= Date.now()) e.date_debut = tr("materiel.la_date_de_debut_doit_etre_dans_le", "La date de début doit être dans le futur.");
  if (!fin) e.date_fin = tr("materiel.indiquez_la_date_de_fin", "Indiquez la date de fin.");
  else if (debut && fin.getTime() <= debut.getTime()) e.date_fin = tr("materiel.la_date_de_fin_doit_etre_posterieure", "La date de fin doit être postérieure à la date de début.");
  return e;
}

export function ReservationForm() {
  const router = useRouter();
  const toast = useToast();
  const params = useSearchParams();
  const prefill = params.get("equipement") ?? "";
  const { can } = usePermissions();
  const canMissions = can("missions.view");

  const equipements = useEquipementsDisponibles();
  const missions = useMissions(undefined, { enabled: canMissions });
  const create = useCreateReservation();

  const [values, setValues] = useState<Values>({ ...EMPTY, equipement: prefill });
  const [errors, setErrors] = useState<Errors>({});
  // La route est conservée (<Activity>) : si on revient avec un autre ?equipement=, on le reprend.
  const [lastPrefill, setLastPrefill] = useState(prefill);
  if (prefill !== lastPrefill) {
    setLastPrefill(prefill);
    if (prefill) setValues((v) => ({ ...v, equipement: prefill }));
  }

  const set = <K extends keyof Values>(k: K, val: Values[K]) => {
    setValues((v) => ({ ...v, [k]: val }));
    setErrors((e) => ({ ...e, [k]: undefined, non_field_errors: undefined }));
  };

  const equipementOptions = useMemo(
    () =>
      (equipements.data ?? []).map((e) => ({
        value: e.id_equipement,
        label: [e.nom, e.reference, e.site_nom].filter(Boolean).join(" · "),
      })),
    [equipements.data],
  );
  const selected = equipements.data?.find((e) => e.id_equipement === values.equipement);
  const prefillUnavailable = !!values.equipement && !!equipements.data && !selected;

  const missionOptions = useMemo(
    () =>
      (missions.data ?? [])
        .filter((m) => m.statut !== "livree" && m.statut !== "annulee")
        .map((m) => ({ value: m.id_mission, label: `${m.reference} — ${m.titre}` })),
    [missions.data],
  );

  function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    const e = validate(values);
    if (prefillUnavailable) e.equipement = tr("materiel.cet_equipement_n_est_pas_disponible_a", "Cet équipement n’est pas disponible à la réservation.");
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;

    create.mutate(
      {
        equipement: values.equipement,
        mission: values.mission || null,
        date_debut: localInputToIso(values.date_debut),
        date_fin: localInputToIso(values.date_fin),
        motif: values.motif.trim(),
      },
      {
        onSuccess: (r) => {
          toast.success(tr("materiel.demande_de_reservation_envoyee", "Demande de réservation envoyée"), tr("materiel.elle_sera_examinee_par_un_responsable", "Elle sera examinée par un responsable."));
          setValues(EMPTY);
          setErrors({});
          router.push(r.id_reservation ? `/materiel/reservations/${r.id_reservation}` : "/materiel/reservations");
        },
        onError: (err) => {
          if (err instanceof ApiError && err.fields) setErrors(err.fields as Errors);
          toast.error(tr("materiel.reservation_impossible", "Réservation impossible"), getErrorMessage(err));
        },
      },
    );
  }

  const header = (
    <PageHeader
      title={tr("materiel.nouvelle_reservation", "Nouvelle réservation")}
      description={tr("materiel.demandez_la_mise_a_disposition_d_un", "Demandez la mise à disposition d’un équipement pour une période donnée.")}
      back={{ href: "/materiel/reservations", label: tr("materiel.reservations", "Réservations") }}
    />
  );

  if (equipements.isError) {
    return (
      <>
        {header}
        <ErrorState message={getErrorMessage(equipements.error)} onRetry={equipements.refetch} retrying={equipements.isFetching} />
      </>
    );
  }

  if (equipements.data && equipements.data.length === 0) {
    return (
      <>
        {header}
        <Card>
          <EmptyState
            icon={<PackageSearch size={22} />}
            title={tr("materiel.aucun_equipement_disponible", "Aucun équipement disponible")}
            description={tr("materiel.tout_le_materiel_est_actuellement", "Tout le matériel est actuellement réservé, sorti ou en maintenance. Réessayez plus tard.")}
            action={<Link href="/materiel/equipements" className={buttonClasses("secondary", "sm")}>{tr("materiel.voir_les_equipements", "Voir les équipements")}</Link>}
          />
        </Card>
      </>
    );
  }

  const general = errors.non_field_errors;

  return (
    <>
      {header}
      <form onSubmit={onSubmit} noValidate className="max-w-3xl">
        <Card>
          <div className="grid gap-5">
            {general && <ErrorState message={Array.isArray(general) ? general.join(" ") : general} />}

            <Field
              label={tr("materiel.equipement", "Équipement")}
              required
              error={errors.equipement}
              hint={
                selected
                  ? [selected.categorie_nom, selected.marque, selected.modele].filter(Boolean).join(" · ") || undefined
                  : tr("materiel.seuls_les_equipements_disponibles", "Seuls les équipements disponibles sont proposés.")
              }
            >
              {equipements.isPending ? (
                <Skeleton className="h-10 w-full" />
              ) : (
                <Select
                  value={selected ? values.equipement : ""}
                  onChange={(e) => set("equipement", e.target.value)}
                  options={equipementOptions}
                  placeholder={tr("materiel.selectionnez_un_equipement", "Sélectionnez un équipement…")}
                />
              )}
            </Field>
            {prefillUnavailable && (
              <p role="alert" className="-mt-3 flex items-center gap-2 text-sm text-warning">
                <AlertTriangle size={14} aria-hidden /> {tr("materiel.l_equipement_demande_n_est_pas", "L’équipement demandé n’est pas disponible actuellement : choisissez-en un autre.")}</p>
            )}

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={tr("materiel.debut", "Début")} required error={errors.date_debut}>
                <Input type="datetime-local" value={values.date_debut} onChange={(e) => set("date_debut", e.target.value)} />
              </Field>
              <Field label={tr("materiel.fin", "Fin")} required error={errors.date_fin}>
                <Input
                  type="datetime-local"
                  value={values.date_fin}
                  min={values.date_debut || undefined}
                  onChange={(e) => set("date_fin", e.target.value)}
                />
              </Field>
            </div>
            {values.date_debut && values.date_fin && !errors.date_debut && !errors.date_fin && (
              <p className="-mt-3 text-xs text-fg-subtle">
                {tr("materiel.du_x_au_x", { date_debut: fmtDateTime(localInputToIso(values.date_debut)), date_fin: fmtDateTime(localInputToIso(values.date_fin)) }, "Du {date_debut} au {date_fin}")}</p>
            )}

            {canMissions && (
              <Field label={tr("materiel.mission", "Mission")} error={errors.mission} hint={tr("materiel.facultatif_rattachez_la_reservation_a", "Facultatif : rattachez la réservation à une mission en cours ou à venir.")}>
                {missions.isPending ? (
                  <Skeleton className="h-10 w-full" />
                ) : (
                  <Select
                    value={values.mission}
                    onChange={(e) => set("mission", e.target.value)}
                    options={missionOptions}
                    placeholder={missions.isError ? tr("materiel.missions_indisponibles", "Missions indisponibles") : tr("materiel.aucune_mission", "Aucune mission")}
                    disabled={missions.isError}
                  />
                )}
              </Field>
            )}

            <Field label={tr("materiel.motif", "Motif")} error={errors.motif} hint={tr("materiel.usage_prevu_lieu_contraintes", "Usage prévu, lieu, contraintes particulières…")}>
              <Textarea value={values.motif} onChange={(e) => set("motif", e.target.value)} rows={4} maxLength={2000} />
            </Field>
          </div>

          <div className="mt-6 flex flex-col-reverse gap-2 border-t border-border pt-5 sm:flex-row sm:justify-end">
            <Link href="/materiel/reservations" className={buttonClasses("secondary", "md")}>{tr("materiel.annuler", "Annuler")}</Link>
            <Button type="submit" loading={create.isPending} icon={<CalendarPlus size={16} aria-hidden />}>
              {tr("materiel.envoyer_la_demande", "Envoyer la demande")}</Button>
          </div>
        </Card>
      </form>
    </>
  );
}
