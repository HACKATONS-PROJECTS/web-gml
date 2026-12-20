"use client";
import { useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { LayoutGrid, Network, Search, X } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { PHOTOS } from "@/lib/images";
import QueryBoundary from "@/components/QueryBoundary";
import type { UserListItem } from "@/lib/api/types";
import { fullName, leadsByDept, staffOnly } from "@/lib/directory";
import { useAppartenances, useDepartements, useDirectory, useMe } from "@/lib/queries";
import { useOpenDirectConversation } from "@/lib/useDiscussions";
import { useTranslation } from "@/lib/i18n";
import OrgChart from "./OrgChart";
import PersonCard, { type ChatAction } from "./PersonCard";
import PersonSheet from "./PersonSheet";

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Annuaire du personnel : trouver un interlocuteur (rôle, équipe, coordonnées) et voir l'organigramme. */
export default function DirectoryView() {
  const directory = useDirectory();
  const departements = useDepartements();
  const appartenances = useAppartenances();
  const { t } = useTranslation();
  const [tab, setTab] = useState<"people" | "org">("people");
  const [search, setSearch] = useState("");
  const [dept, setDept] = useState("");
  const [open, setOpen] = useState<UserListItem | null>(null);

  // « Message » : rouvre la discussion directe existante avec la personne, ou la crée, puis l'affiche
  const router = useRouter();
  const { data: me } = useMe();
  const openDirect = useOpenDirectConversation();
  const chatWith = (u: UserListItem): ChatAction | undefined =>
    me && u.id_utilisateur !== me.id_utilisateur
      ? {
          pending: openDirect.isPending && openDirect.variables === u.id_utilisateur,
          error: openDirect.isError && openDirect.variables === u.id_utilisateur
            ? t("directory.openChatError")
            : null,
          start: () =>
            openDirect.mutate(u.id_utilisateur, {
              onSuccess: (c) => router.push(`/discussions/${c.id_conversation}`),
            }),
        }
      : undefined;

  const leads = useMemo(() => leadsByDept(appartenances.data), [appartenances.data]);
  const staff = useMemo(() => staffOnly(directory.data ?? []).sort((a, b) => fullName(a).localeCompare(fullName(b))), [directory.data]);
  const isLead = (u: UserListItem) => [...leads.values()].some((ids) => ids.has(u.id_utilisateur));
  const managerOf = (u: UserListItem) => {
    const ids = leads.get(u.departements?.[0] ?? "");
    return ids ? staff.find((s) => ids.has(s.id_utilisateur)) : undefined;
  };

  // Départements qui ont du monde, avec leur effectif
  const deptCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const u of staff) for (const d of u.departements ?? []) counts.set(d, (counts.get(d) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [staff]);

  // Recherche par mots, dans n'importe quel ordre et sans accents (« regisseur eclairage » trouve « Régisseur Son & Éclairage »)
  const words = norm(search).split(/\s+/).filter(Boolean);
  const shown = staff.filter((u) => {
    if (dept && !u.departements?.includes(dept)) return false;
    const text = norm(`${fullName(u)} ${u.fonction} ${u.email} ${u.departements?.join(" ")}`);
    return words.every((w) => text.includes(w));
  });

  const pill = (active: boolean) =>
    `shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
      active ? "bg-ink text-white" : "bg-white text-soft ring-1 ring-line hover:text-ink hover:ring-stone-300"
    }`;

  return (
    <div className="space-y-5">
      <PageHeader
        kicker={t("directory.kicker", "Équipe & organisation")}
        title={t("directory.title", "Annuaire du personnel")}
        description={t("directory.description", "Retrouvez un collègue, son rôle, son équipe et ses coordonnées — sans passer par le bouche-à-oreille.")}
      >
        <div role="tablist" aria-label={t("directory.displayAria")} className="flex rounded-xl bg-white p-1 ring-1 ring-line">
          {[
            { id: "people" as const, label: t("directory.tabPeople", "Collaborateurs"), icon: LayoutGrid },
            { id: "org" as const, label: t("directory.tabOrg", "Organigramme"), icon: Network },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`inline-flex min-h-9 items-center gap-2 rounded-lg px-3.5 text-sm font-semibold transition-colors ${
                tab === id ? "bg-ink text-white" : "text-soft hover:text-ink"
              }`}
            >
              <Icon size={16} aria-hidden /> {label}
            </button>
          ))}
        </div>
      </PageHeader>

      <div className="mx-auto w-full max-w-7xl space-y-4 px-4 sm:px-6 lg:px-8">
        {tab === "people" && (
          <section aria-label={t("directory.teamTitle")} className="card flex flex-col overflow-hidden !p-0 sm:flex-row">
            <div className="relative h-40 w-full shrink-0 sm:h-auto sm:min-h-36 sm:w-64 lg:w-80">
              <Image src={PHOTOS.team.src} alt={PHOTOS.team.alt} fill sizes="(min-width: 1024px) 320px, (min-width: 640px) 256px, 100vw" className="object-cover object-[50%_30%]" />
            </div>
            <div className="flex flex-col justify-center gap-1 p-4 sm:p-5">
              <p className="kicker">{t("directory.teamTitle", "L’équipe Dokoti")}</p>
              <p className="font-display text-lg font-semibold text-ink">
                {staff.length ? t("directory.staffCount", { count: staff.length }) : t("directory.ourStaff")}, {deptCounts.length ? t("directory.unitsCount", { count: deptCounts.length }) : t("directory.severalUnits")}
              </p>
              <p className="max-w-xl text-sm leading-relaxed text-soft">
                {t("directory.teamDesc", "Photographes, vidéastes, maquilleuses, régisseurs et équipes support : chaque fiche donne le rôle, l’équipe et la bonne façon de joindre la personne.")}
              </p>
            </div>
          </section>
        )}
        <QueryBoundary query={directory}>
          {() =>
            tab === "org" ? (
              <OrgChart staff={staff} departements={departements.data ?? []} leads={leads} onOpen={setOpen} />
            ) : (
              <>
                <div className="relative">
                  <Search size={18} aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-soft" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t("directory.searchPlaceholder", "Nom, fonction, e-mail…")}
                    aria-label={t("directory.searchPlaceholder", "Rechercher un collègue")}
                    className="field !min-h-12 !rounded-xl !pl-11 !text-[15px]"
                  />
                  {search && (
                    <button type="button" onClick={() => setSearch("")} aria-label={t("common.clearSearch")} className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-soft hover:bg-paper">
                      <X size={16} />
                    </button>
                  )}
                </div>

                <div role="tablist" aria-label={t("directory.departmentsAria")} className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
                  <button role="tab" aria-selected={!dept} onClick={() => setDept("")} className={pill(!dept)}>
                    {t("common.all")} <span className="ml-1 opacity-60">{staff.length}</span>
                  </button>
                  {deptCounts.map(([d, n]) => (
                    <button key={d} role="tab" aria-selected={dept === d} onClick={() => setDept(d)} className={pill(dept === d)}>
                      {d} <span className="ml-1 opacity-60">{n}</span>
                    </button>
                  ))}
                </div>

                {shown.length === 0 ? (
                  <div className="card py-12 text-center">
                    <p className="font-medium text-ink">{t("directory.noMatch", { q: search })}</p>
                    <p className="mt-1 text-sm text-soft">{t("directory.tryOther")}</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {shown.map((u) => (
                      <PersonCard key={u.id_utilisateur} u={u} lead={isLead(u)} chat={chatWith(u)} onOpen={() => setOpen(u)} />
                    ))}
                  </div>
                )}
              </>
            )
          }
        </QueryBoundary>
      </div>

      {open && (
        <PersonSheet key={open.id_utilisateur} u={open} lead={isLead(open)} manager={managerOf(open)} chat={chatWith(open)} onClose={() => setOpen(null)} onOpenPerson={setOpen} />
      )}
    </div>
  );
}
