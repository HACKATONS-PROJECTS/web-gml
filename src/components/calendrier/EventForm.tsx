"use client";
import { tr } from "@/lib/i18n-core";
import { useState } from "react";
import { ArrowLeft, ArrowRight, CalendarPlus, Loader2 } from "lucide-react";
import Modal from "@/components/admin/Modal";
import SearchableSelect from "@/components/SearchableSelect";
import FormStepper from "@/components/FormStepper";
import { getErrorMessage } from "@/lib/api/client";
import type { EvenementType } from "@/lib/api/calendar";
import { EVENT_TYPES } from "@/lib/calendar";
import { useCreateEvent } from "@/lib/queries";
import { useSiteDepartement } from "@/lib/useSiteDepartement";

const label = "mb-1.5 block text-sm font-semibold text-ink";
const TYPES: EvenementType[] = ["reunion", "mission", "formation", "atelier", "evenement_interne", "conge", "autre"];
const pad = (n: number) => String(n).padStart(2, "0");
const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const steps = () => [
  { id: 1, label: tr("calendar.form.stepActivity") },
  { id: 2, label: tr("calendar.form.stepDate") },
];

/** Ajout d'une activité au planning partagé en plusieurs étapes. */
export default function EventForm({ day, onClose }: { day: Date; onClose: () => void }) {
  const create = useCreateEvent();
  const org = useSiteDepartement();

  const [step, setStep] = useState(1);
  const [titre, setTitre] = useState("");
  const [type, setType] = useState<EvenementType>("reunion");
  const [date, setDate] = useState(isoDate(day));
  const [from, setFrom] = useState("09:00");
  const [to, setTo] = useState("10:00");
  const [allDay, setAllDay] = useState(false);
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  const nextStep = () => {
    if (titre.trim().length < 3) return setError(tr("calendar.form.errTitle"));
    setError("");
    setStep(2);
  };

  const prevStep = () => {
    setError("");
    setStep(1);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 2) {
      nextStep();
      return;
    }
    if (titre.trim().length < 3) return setError(tr("calendar.form.errTitle"));
    const start = new Date(`${date}T${allDay ? "00:00" : from}`);
    const end = new Date(`${date}T${allDay ? "23:59" : to}`);
    if (end <= start) return setError(tr("calendar.form.errEnd"));
    setError("");
    create.mutate(
      {
        titre: titre.trim(),
        description,
        type_evenement: type,
        date_debut: start.toISOString(),
        date_fin: end.toISOString(),
        est_journee_entiere: allDay,
        site: org.site || null,
        departement: org.departement || null,
        est_public: true,
      },
      { onSuccess: onClose },
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={tr("calendar.newActivity")}
      subtitle={tr("calendar.form.subtitle")}
      icon={<CalendarPlus size={20} />}
      size="lg"
    >
      <div className="space-y-6">
        {/* Stepper */}
        <FormStepper steps={steps()} currentStep={step} onStepClick={(s) => s < step && setStep(s)} />

        <form onSubmit={(e) => { e.preventDefault(); if (step < 2) nextStep(); else submit(e); }} className="space-y-5">
          {/* ══════════ ÉTAPE 1 : ACTIVITÉ & TYPE ══════════ */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label htmlFor="evt-titre" className={label}>
                  {tr("calendar.form.title")} <span className="text-urgent">*</span>
                </label>
                <input
                  id="evt-titre"
                  className="field !text-[15px]"
                  value={titre}
                  onChange={(e) => setTitre(e.target.value)}
                  maxLength={200}
                  placeholder={tr("calendar.form.titlePlaceholder")}
                  autoFocus
                />
              </div>

              <fieldset>
                <legend className={label}>{tr("calendar.form.type")}</legend>
                <div className="flex flex-wrap gap-2">
                  {TYPES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={type === t}
                      onClick={() => setType(t)}
                      className={`rounded-full px-3 py-1.5 text-sm font-medium ring-1 transition-colors ${
                        type === t ? EVENT_TYPES[t].chip + " !ring-2" : "bg-white text-soft ring-line hover:text-ink"
                      }`}
                    >
                      {EVENT_TYPES[t].label}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="grid gap-4 sm:grid-cols-2">
                <SearchableSelect
                  id="evt-site"
                  label={tr("calendar.form.site")}
                  options={org.siteOptions}
                  value={org.site}
                  onChange={(val) => org.setSite(val)}
                  placeholder={tr("calendar.form.allSites")}
                  searchPlaceholder={tr("calendar.form.searchSite")}
                  clearable
                />
                <SearchableSelect
                  id="evt-dept"
                  label={tr("calendar.form.department")}
                  options={org.deptOptions}
                  value={org.departement}
                  onChange={(val) => org.setDepartement(val)}
                  placeholder={org.site ? tr("calendar.form.wholeSite") : tr("calendar.form.wholeCompany")}
                  searchPlaceholder={tr("calendar.form.searchDept")}
                  clearable
                />
              </div>
            </div>
          )}

          {/* ══════════ ÉTAPE 2 : DATE & HORAIRES ══════════ */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="col-span-2 sm:col-span-1">
                  <label htmlFor="evt-date" className={label}>{tr("common.date")}</label>
                  <input id="evt-date" type="date" className="field !text-[15px]" value={date} onChange={(e) => setDate(e.target.value)} />
                </div>
                {!allDay && (
                  <>
                    <div>
                      <label htmlFor="evt-from" className={label}>{tr("calendar.form.start")}</label>
                      <input id="evt-from" type="time" className="field !text-[15px]" value={from} onChange={(e) => setFrom(e.target.value)} />
                    </div>
                    <div>
                      <label htmlFor="evt-to" className={label}>{tr("calendar.form.end")}</label>
                      <input id="evt-to" type="time" className="field !text-[15px]" value={to} onChange={(e) => setTo(e.target.value)} />
                    </div>
                  </>
                )}
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 text-[15px] text-ink">
                <input type="checkbox" className="size-4 accent-[#2b66a6]" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} />
                {tr("calendar.form.allDay")}
              </label>

              <div>
                <label htmlFor="evt-desc" className={label}>
                  {tr("calendar.form.details")} <span className="font-normal text-soft">{tr("calendar.form.detailsHint")}</span>
                </label>
                <textarea
                  id="evt-desc"
                  rows={3}
                  className="field !text-[15px]"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={tr("calendar.form.detailsPlaceholder")}
                />
              </div>
            </div>
          )}

          {/* Erreurs */}
          {(error || create.isError) && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-urgent ring-1 ring-red-200">
              {error || getErrorMessage(create.error)}
            </p>
          )}

          {/* Actions */}
          <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              {step > 1 ? (
                <button type="button" className="btn-ghost !w-auto" onClick={prevStep}>
                  <ArrowLeft size={16} /> {tr("common.previous")}
                </button>
              ) : (
                <button type="button" className="btn-ghost !w-auto" onClick={onClose}>
                  {tr("common.cancel")}
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {step === 1 ? (
                <button
                  key="evt-btn-next"
                  type="button"
                  className="btn !w-auto"
                  onClick={(e) => {
                    e.preventDefault();
                    nextStep();
                  }}
                >
                  {tr("common.continue")} <ArrowRight size={16} />
                </button>
              ) : (
                <button key="evt-btn-submit" type="submit" className="btn !w-auto" disabled={create.isPending}>
                  {create.isPending ? (
                    <Loader2 size={16} className="animate-spin" aria-hidden />
                  ) : (
                    <CalendarPlus size={16} aria-hidden />
                  )}
                  {tr("calendar.form.submit")}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </Modal>
  );
}
