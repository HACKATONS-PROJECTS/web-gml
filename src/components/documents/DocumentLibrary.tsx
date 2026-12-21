"use client";
import { useState } from "react";
import { Search, Upload, X } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import QueryBoundary from "@/components/QueryBoundary";
import SiteScopeNotice from "@/components/SiteScopeNotice";
import { can } from "@/lib/permissions";
import { STATUS_FILTERS } from "@/lib/documents";
import { useDepartements, useDocCategories, useDocs, useMe } from "@/lib/queries";
import { useDebounced } from "@/lib/useDebounced";
import { useTranslation } from "@/lib/i18n";
import DocRow from "./DocRow";
import UploadModal from "./UploadModal";
import { PAGE_SIZE } from "@/lib/api/client";
import { TablePager, usePageState } from "@/components/TablePager";

/** Documents administratifs : un seul endroit pour la version de référence des fiches, cahiers des charges et comptes rendus. */
export default function DocumentLibrary() {
  const { data: me } = useMe();
  const { t } = useTranslation();
  const categories = useDocCategories();
  const departements = useDepartements();
  const [categorie, setCategorie] = useState("");
  const [departement, setDepartement] = useState("");
  const [statut, setStatut] = useState("");
  const [search, setSearch] = useState("");
  const [uploading, setUploading] = useState(false);
  const q = useDebounced(search.trim());
  const [pageNo, setPageNo] = usePageState(`${categorie}|${departement}|${statut}|${q}`);
  const docs = useDocs({ categorie, departement, statut, search: q || undefined, page: pageNo });

  const total = categories.data?.reduce((n, c) => n + c.nb_documents, 0);
  const pill = (active: boolean) =>
    `shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
      active ? "bg-ink text-white" : "bg-white text-soft ring-1 ring-line hover:text-ink hover:ring-stone-300"
    }`;

  return (
    <div className="space-y-5">
      <PageHeader
        kicker={t("documents.kicker", "Archive & versions")}
        title={t("documents.title", "Documents administratifs")}
        description={t("documents.description", "Fiches de mission, cahiers des charges et comptes rendus : une seule version de référence, avec son historique.")}
        width="max-w-5xl"
      >
        {can(me, "documents.upload") && (
          <button data-gmlia="deposer-document" type="button" className="btn" onClick={() => setUploading(true)}>
            <Upload size={17} aria-hidden /> {t("documents.upload", "Déposer un document")}
          </button>
        )}
      </PageHeader>

      <div className="mx-auto w-full max-w-5xl space-y-4 px-4 sm:px-6 lg:px-8">
        <SiteScopeNotice subject="les documents confidentiels" global="de vos départements" own="dont vous êtes l’auteur" />

        {/* ── Catégories ── */}
        <div role="tablist" aria-label={t("documents.categories")} className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
          <button role="tab" aria-selected={!categorie} onClick={() => setCategorie("")} className={pill(!categorie)}>
            {t("documents.all", "Tous")}{total !== undefined && <span className="ml-1.5 opacity-60">{total}</span>}
          </button>
          {categories.data?.map((c) => (
            <button key={c.id_categorie} role="tab" aria-selected={categorie === c.id_categorie} onClick={() => setCategorie(c.id_categorie)} className={pill(categorie === c.id_categorie)}>
              {c.nom}
              <span className="ml-1.5 opacity-60">{c.nb_documents}</span>
            </button>
          ))}
        </div>

        {/* ── Recherche, département, statut ── */}
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search size={18} aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-soft" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("documents.searchPlaceholder", "Rechercher un document…")}
              aria-label={t("documents.searchPlaceholder", "Rechercher un document")}
              className="field !min-h-12 !rounded-xl !pl-11 !text-[15px]"
            />
            {search && (
              <button type="button" onClick={() => setSearch("")} aria-label={t("common.clearSearch")} className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-soft hover:bg-paper">
                <X size={16} />
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:flex">
          <select value={departement} onChange={(e) => setDepartement(e.target.value)} aria-label={t("calendar.form.departmentShort")} className="field !min-h-12 !rounded-xl !text-[15px] sm:!w-56">
            <option value="">{t("calendar.allDepartments")}</option>
            {departements.data?.map((d) => (
              <option key={d.id_departement} value={d.id_departement}>
                {d.nom}
              </option>
            ))}
          </select>
          <select value={statut} onChange={(e) => setStatut(e.target.value)} aria-label={t("common.status")} className="field !min-h-12 !rounded-xl !text-[15px] sm:!w-44">
            {STATUS_FILTERS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.id ? s.label : t("documents.allStatuses")}
              </option>
            ))}
          </select>
          </div>
        </div>

        {/* ── Liste ── */}
        <QueryBoundary query={docs}>
          {(page) =>
            page.results.length === 0 ? (
              <div className="card py-12 text-center">
                <p className="font-medium text-ink">{q ? t("documents.noResultsFor", { q }) : t("documents.noResults")}</p>
                <p className="mt-1 text-sm text-soft">{t("documents.tryOther")}</p>
              </div>
            ) : (
              <div className="space-y-2">
                <ul className="card divide-y divide-line !p-1.5 sm:!p-2">
                  {page.results.map((d) => (
                    <li key={d.id_document}>
                      <DocRow d={d} />
                    </li>
                  ))}
                </ul>
                <p className="text-center text-sm text-soft">
                  {page.count} document{page.count > 1 ? "s" : ""}
                </p>
                <TablePager page={pageNo} pages={Math.max(1, Math.ceil(page.count / PAGE_SIZE))} total={page.count} pageSize={PAGE_SIZE} onChange={setPageNo} className="card !py-3" />
              </div>
            )
          }
        </QueryBoundary>
      </div>

      {uploading && <UploadModal onClose={() => setUploading(false)} />}
    </div>
  );
}
