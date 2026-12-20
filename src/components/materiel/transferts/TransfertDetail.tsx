"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeftRight, Ban, Check, ClipboardList, PackageCheck, Truck } from "lucide-react";
import { buttonClasses, Card, EmptyState, ErrorState, PageHeader, Skeleton, StatusBadge } from "@/components/materiel/ui";
import { ApiError, getErrorMessage } from "@/lib/materiel/api";
import type { Transfert } from "@/lib/materiel/api/materiel";
import { cn } from "@/lib/materiel/cn";
import { fmtDateTime } from "@/lib/materiel/format";
import { useTransfert } from "@/lib/materiel/queries";
import { TransfertActions, TransfertDeleteButton } from "./TransfertActions";
import { Route } from "./TransfertsList";
import { tr } from "@/lib/i18n-core";

export function TransfertDetailFromParams() {
  const { id } = useParams<{ id: string }>();
  return <TransfertDetail id={id} />;
}

const BACK = { href: "/admin/materiel?tab=transferts", get label() { return tr("materiel.transferts", "Transferts"); } };

export function TransfertDetail({ id }: { id: string }) {
  const q = useTransfert(id);

  if (q.isPending) {
    return (
      <div className="space-y-6" aria-busy>
        <Skeleton className="h-8 w-72" />
        <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (q.isError) {
    const notFound = q.error instanceof ApiError && q.error.status === 404;
    return (
      <>
        <PageHeader title={tr("materiel.transfert", "Transfert")} back={BACK} />
        <Card>
          {notFound ? (
            <EmptyState
              icon={<ArrowLeftRight size={22} />}
              title={tr("materiel.transfert_introuvable", "Transfert introuvable")}
              description={tr("materiel.ce_transfert_n_existe_pas_ou_n_est", "Ce transfert n’existe pas ou n’est plus accessible.")}
              action={<Link href="/admin/materiel?tab=transferts" className={buttonClasses("secondary", "sm")}>{tr("materiel.retour_aux_transferts", "Retour aux transferts")}</Link>}
            />
          ) : (
            <ErrorState message={getErrorMessage(q.error)} onRetry={() => q.refetch()} retrying={q.isFetching} />
          )}
        </Card>
      </>
    );
  }

  const t = q.data;
  return (
    <>
      <PageHeader
        back={BACK}
        title={
          <span className="inline-flex flex-wrap items-center gap-3">
            {t.equipement_nom}
            <StatusBadge kind="transfert" value={t.statut} />
          </span>
        }
        description={<Route t={t} />}
        actions={<><TransfertDeleteButton transfert={t} /><TransfertActions transfert={t} /></>}
      />

      {t.statut === "en_transit" && (
        <p className="mb-6 flex items-start gap-2 rounded-lg bg-accent-soft px-4 py-3 text-sm text-fg">
          <Truck size={16} aria-hidden className="mt-0.5 shrink-0 text-accent-fg" />
          {tr("materiel.en_route_rattache_a_v", { date_transit: fmtDateTime(t.date_transit), v: t.site_destination_nom ? tr("materiel.le_site_x", { nom: t.site_destination_nom }, "le site {nom}") : tr("materiel.le_site_de_destination", "le site de destination") }, "Équipement en route depuis le {date_transit}. À la réception, il sera rattaché à {v}.")}</p>
      )}

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card title={tr("materiel.informations", "Informations")}>
          <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            <Info label={tr("materiel.equipement", "Équipement")}>
              <Link href={`/admin/materiel/${t.equipement}`} className="font-medium text-fg hover:text-accent-fg hover:underline">
                {t.equipement_nom}
              </Link>
            </Info>
            <Info label={tr("materiel.statut", "Statut")}>
              <StatusBadge kind="transfert" value={t.statut} />
            </Info>
            <Info label={tr("materiel.site_d_origine", "Site d’origine")}>{t.site_origine_nom ?? "—"}</Info>
            <Info label={tr("materiel.site_de_destination", "Site de destination")}>{t.site_destination_nom ?? "—"}</Info>
            <Info label={tr("materiel.demandeur", "Demandeur")}>{t.demandeur_nom || "—"}</Info>
            <Info label={tr("materiel.valide_par", "Validé par")}>{t.valide_par_nom || "—"}</Info>
            <Info label={tr("materiel.motif", "Motif")} className="sm:col-span-2">
              {t.motif ? <span className="whitespace-pre-line">{t.motif}</span> : <span className="text-fg-subtle">{tr("materiel.aucun_motif_renseigne", "Aucun motif renseigné")}</span>}
            </Info>
          </dl>
        </Card>

        <Card title={tr("materiel.suivi", "Suivi")}>
          <Timeline t={t} />
        </Card>
      </div>
    </>
  );
}

function Info({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-xs font-medium text-fg-muted">{label}</dt>
      <dd className="mt-1 text-sm text-fg">{children}</dd>
    </div>
  );
}

type StepState = "done" | "current" | "upcoming" | "cancelled";
type Step = { title: string; date: string | null; detail?: string | null; icon: ReactNode; state: StepState };

function steps(t: Transfert): Step[] {
  const order = { demande: 0, en_transit: 1, recu: 2, annule: -1 } as const;
  const reached = order[t.statut];
  const stateOf = (i: number): StepState => (reached >= 2 || i < reached ? "done" : i === reached ? "current" : "upcoming");

  const demande: Step = {
    title: tr("materiel.demande", "Demandé"),
    date: t.date_demande,
    detail: t.demandeur_nom ? `par ${t.demandeur_nom}` : null,
    icon: <ClipboardList size={14} aria-hidden />,
    state: t.statut === "annule" ? "done" : stateOf(0),
  };
  if (t.statut === "annule") {
    return [
      demande,
      ...(t.date_transit
        ? [{ title: tr("materiel.en_transit", "En transit"), date: t.date_transit, detail: t.valide_par_nom ? tr("materiel.valide_par_x", { valide_par_nom: t.valide_par_nom }, "validé par {valide_par_nom}") : null, icon: <Truck size={14} aria-hidden />, state: "done" as const }]
        : []),
      { title: tr("materiel.annule", "Annulé"), date: null, detail: tr("materiel.ce_transfert_a_ete_annule", "Ce transfert a été annulé."), icon: <Ban size={14} aria-hidden />, state: "cancelled" },
    ];
  }
  return [
    demande,
    {
      title: tr("materiel.en_transit", "En transit"),
      date: t.date_transit,
      detail: t.valide_par_nom ? tr("materiel.valide_par_x", { valide_par_nom: t.valide_par_nom }, "validé par {valide_par_nom}") : null,
      icon: <Truck size={14} aria-hidden />,
      state: stateOf(1),
    },
    {
      title: tr("materiel.recu", "Reçu"),
      date: t.date_reception,
      detail: t.date_reception ? `sur le site ${t.site_destination_nom ?? "de destination"}` : null,
      icon: <PackageCheck size={14} aria-hidden />,
      state: stateOf(2),
    },
  ];
}

const DOT: Record<StepState, string> = {
  done: "border-success bg-success-soft text-success",
  current: "border-accent bg-accent-soft text-accent-fg",
  upcoming: "border-border bg-surface-2 text-fg-subtle",
  cancelled: "border-border-strong bg-neutral-soft text-neutral",
};

function Timeline({ t }: { t: Transfert }) {
  const list = steps(t);
  return (
    <ol className="space-y-0">
      {list.map((s, i) => (
        <li key={s.title} className="relative flex gap-3 pb-6 last:pb-0" aria-current={s.state === "current" ? "step" : undefined}>
          {i < list.length - 1 && (
            <span aria-hidden className={cn("absolute left-[13px] top-7 bottom-0 w-px", s.state === "done" ? "bg-success/50" : "bg-border")} />
          )}
          <span className={cn("relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full border", DOT[s.state])}>
            {s.state === "done" ? <Check size={14} aria-hidden /> : s.icon}
          </span>
          <div className="min-w-0 pt-0.5">
            <p className={cn("text-sm font-medium", s.state === "upcoming" ? "text-fg-subtle" : "text-fg")}>
              {s.title}
              {s.state === "current" && <span className="sr-only"> {tr("materiel.etape_actuelle_2", "(étape actuelle)")}</span>}
            </p>
            <p className="text-sm text-fg-muted">
              {s.date ? fmtDateTime(s.date) : s.state === "upcoming" ? tr("materiel.en_attente", "En attente") : s.state === "current" ? tr("materiel.en_cours", "En cours") : ""}
              {s.date && s.detail ? " · " : ""}
              {s.date || s.state === "cancelled" ? s.detail : null}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
