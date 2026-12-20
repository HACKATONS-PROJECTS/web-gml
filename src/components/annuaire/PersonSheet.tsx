"use client";
import { tr } from "@/lib/i18n-core";
import { Building2, CalendarDays, Loader2, Mail, MapPin, MessageSquare, Phone, Users } from "lucide-react";
import Modal from "@/components/admin/Modal";
import type { UserListItem } from "@/lib/api/types";
import { STATUT, deptColor, fullName } from "@/lib/directory";
import { fmtDate } from "@/lib/format";
import { useUserDetail } from "@/lib/queries";
import PersonAvatar from "./PersonAvatar";
import type { ChatAction } from "./PersonCard";

/** Fiche détaillée : coordonnées, équipe, responsable, compétences et présentation. */
export default function PersonSheet({
  u,
  lead,
  manager,
  chat,
  onClose,
  onOpenPerson,
}: {
  u: UserListItem;
  lead: boolean;
  manager?: UserListItem;
  chat?: ChatAction;
  onClose: () => void;
  onOpenPerson: (u: UserListItem) => void;
}) {
  const detail = useUserDetail(u.id_utilisateur);
  const d = detail.data;
  const dept = u.departements?.[0];
  const away = STATUT[u.statut];
  const skills = (d?.competences ?? "").split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);
  const row = "flex items-center gap-3 py-2.5 text-[15px]";

  return (
    <Modal
      open
      onClose={onClose}
      title={fullName(u)}
      subtitle={u.fonction || tr("directory.dokotiStaff")}
      size="md"
    >
      <div className="-mt-2 space-y-5">
        <div className="flex items-center gap-4">
          <PersonAvatar u={u} size="lg" />
          <div className="min-w-0">
            <p className="text-lg font-medium leading-snug text-ink">{u.fonction || "—"}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {dept && <span className={`rounded-full px-2.5 py-0.5 text-sm font-semibold ring-1 ${deptColor(dept).chip}`}>{dept}</span>}
              {lead && <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-sm font-semibold text-accent-dark ring-1 ring-amber-200">{tr("labels.missionRoles.responsable")}</span>}
              {away && <span className="rounded-full bg-paper px-2.5 py-0.5 text-sm font-medium text-soft ring-1 ring-line">{away.label}</span>}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 [&>*]:flex-1">
          {u.numero_de_telephone && (
            <a href={`tel:${u.numero_de_telephone.replace(/\s+/g, "")}`} className="btn">
              <Phone size={17} aria-hidden /> {tr("directory.call")}
            </a>
          )}
          {chat && (
            <button type="button" onClick={chat.start} disabled={chat.pending} className="btn-ghost">
              {chat.pending ? <Loader2 size={17} aria-hidden className="animate-spin" /> : <MessageSquare size={17} aria-hidden />} {tr("chat.message")}
            </button>
          )}
          <a href={`mailto:${u.email}`} className="btn-ghost">
            <Mail size={17} aria-hidden /> E-mail
          </a>
        </div>
        {chat?.error && <p role="alert" className="-mt-3 text-sm font-medium text-red-700">{chat.error}</p>}

        <dl className="divide-y divide-line rounded-xl border border-line px-4">
          {u.numero_de_telephone && (
            <div className={row}>
              <Phone size={17} aria-hidden className="shrink-0 text-soft" />
              <dd className="font-medium text-ink">{u.numero_de_telephone}</dd>
            </div>
          )}
          <div className={row}>
            <Mail size={17} aria-hidden className="shrink-0 text-soft" />
            <dd className="truncate font-medium text-ink">{u.email}</dd>
          </div>
          {d?.sexe && (
            <div className={row}>
              <span className="shrink-0 text-soft text-xs font-semibold uppercase tracking-wider">{tr("directory.gender")}</span>
              <dd className="text-ink">{d.sexe === "M" ? tr("directory.male") : d.sexe === "F" ? tr("directory.female") : tr("labels.eventTypes.autre")}</dd>
            </div>
          )}
          {d?.date_de_naissance && (
            <div className={row}>
              <CalendarDays size={17} aria-hidden className="shrink-0 text-soft" />
              <dd className="text-ink">{tr("directory.bornOn", { date: fmtDate(d.date_de_naissance) })}</dd>
            </div>
          )}
          {u.sites?.length ? (
            <div className={row}>
              <MapPin size={17} aria-hidden className="shrink-0 text-soft" />
              <dd className="text-ink">{u.sites.join(", ")}</dd>
            </div>
          ) : null}
          {u.roles[0] && (
            <div className={row}>
              <Building2 size={17} aria-hidden className="shrink-0 text-soft" />
              <dd className="text-ink">{u.roles.map((r) => r.designation).join(", ")}</dd>
            </div>
          )}
          <div className={row}>
            <CalendarDays size={17} aria-hidden className="shrink-0 text-soft" />
            <dd className="text-ink">{tr("directory.joinedOn", { date: fmtDate(u.date_joined) })}</dd>
          </div>
        </dl>

        {manager && manager.id_utilisateur !== u.id_utilisateur ? (
          <button type="button" onClick={() => onOpenPerson(manager)} className="flex w-full items-center gap-3 rounded-xl bg-paper p-3 text-left transition-colors hover:bg-sand">
            <Users size={18} aria-hidden className="shrink-0 text-soft" />
            <span className="text-[15px] text-soft">
              {tr("directory.teamLead")} <span className="font-semibold text-ink">{fullName(manager)}</span>
            </span>
          </button>
        ) : d?.superieur_nom ? (
          <div className="flex w-full items-center gap-3 rounded-xl bg-paper p-3 text-left border border-line">
            <Users size={18} aria-hidden className="shrink-0 text-soft" />
            <span className="text-[15px] text-soft">
              {tr("directory.manager")} <span className="font-semibold text-ink">{d.superieur_nom}</span>
            </span>
          </div>
        ) : null}

        {skills.length > 0 && (
          <div>
            <p className="mb-2 text-sm font-semibold text-ink">{tr("directory.skills")}</p>
            <div className="flex flex-wrap gap-1.5">
              {skills.map((s) => (
                <span key={s} className="rounded-full bg-paper px-2.5 py-1 text-sm text-ink ring-1 ring-line">{s}</span>
              ))}
            </div>
          </div>
        )}
        {d?.bio && (
          <div>
            <p className="mb-1 text-sm font-semibold text-ink">{tr("directory.about")}</p>
            <p className="whitespace-pre-line text-[15px] leading-relaxed text-soft">{d.bio}</p>
          </div>
        )}
        {detail.isPending && <div className="skeleton h-16" />}
      </div>
    </Modal>
  );
}
