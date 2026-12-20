import { tr } from "@/lib/i18n-core";
import {
  Archive,
  CircleCheck,
  FileArchive,
  FileAudio,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  FileX2,
  File as FileIcon,
  PenLine,
  Presentation,
  RefreshCw,
  type LucideIcon,
} from "lucide-react";
import type { DocNiveau, DocStatut } from "@/lib/api/documents";

// Statut : distingue un document figé (Validé) d'un document encore en discussion (En révision) — cœur de la rubrique.
export const DOC_STATUS: Record<DocStatut, { label: string; hint: string; icon: LucideIcon; badge: string }> = {
  valide: { get label() { return tr("labels.docStatus.valide.label"); }, get hint() { return tr("labels.docStatus.valide.hint"); }, icon: CircleCheck, badge: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  a_valider: { get label() { return tr("labels.docStatus.a_valider.label"); }, get hint() { return tr("labels.docStatus.a_valider.hint"); }, icon: RefreshCw, badge: "bg-amber-50 text-accent-dark ring-amber-200" },
  en_revision: { get label() { return tr("labels.docStatus.en_revision.label"); }, get hint() { return tr("labels.docStatus.en_revision.hint"); }, icon: RefreshCw, badge: "bg-amber-50 text-accent-dark ring-amber-200" },
  brouillon: { get label() { return tr("labels.docStatus.brouillon.label"); }, get hint() { return tr("labels.docStatus.brouillon.hint"); }, icon: PenLine, badge: "bg-paper text-soft ring-line" },
  rejete: { get label() { return tr("labels.docStatus.rejete.label"); }, get hint() { return tr("labels.docStatus.rejete.hint"); }, icon: FileX2, badge: "bg-red-50 text-urgent ring-red-200" },
  archive: { get label() { return tr("labels.docStatus.archive.label"); }, get hint() { return tr("labels.docStatus.archive.hint"); }, icon: Archive, badge: "bg-stone-100 text-stone-600 ring-stone-200" },
};
export const docStatus = (s: string) => DOC_STATUS[s as DocStatut] ?? DOC_STATUS.brouillon;

// Filtres de statut proposés dans la liste (« En révision » regroupe les documents à valider)
export const STATUS_FILTERS = [
  { id: "", get label() { return tr("labels.docFilters.all"); } },
  { id: "valide", get label() { return tr("labels.docFilters.valide"); } },
  { id: "a_valider", get label() { return tr("labels.docFilters.a_valider"); } },
  { id: "brouillon", get label() { return tr("labels.docFilters.brouillon"); } },
  { id: "rejete", get label() { return tr("labels.docFilters.rejete"); } },
] as const;

export const FILE_TYPES: Record<string, { label: string; icon: LucideIcon; tile: string }> = {
  pdf: { get label() { return tr("labels.fileTypes.pdf"); }, icon: FileText, tile: "bg-red-50 text-red-700 ring-red-100" },
  word: { get label() { return tr("labels.fileTypes.word"); }, icon: FileText, tile: "bg-blue-50 text-blue-700 ring-blue-100" },
  excel: { get label() { return tr("labels.fileTypes.excel"); }, icon: FileSpreadsheet, tile: "bg-emerald-50 text-emerald-700 ring-emerald-100" },
  powerpoint: { get label() { return tr("labels.fileTypes.powerpoint"); }, icon: Presentation, tile: "bg-orange-50 text-orange-700 ring-orange-100" },
  image: { get label() { return tr("labels.fileTypes.image"); }, icon: FileImage, tile: "bg-violet-50 text-violet-700 ring-violet-100" },
  video: { get label() { return tr("labels.fileTypes.video"); }, icon: FileVideo, tile: "bg-indigo-50 text-indigo-700 ring-indigo-100" },
  audio: { get label() { return tr("labels.fileTypes.audio"); }, icon: FileAudio, tile: "bg-teal-50 text-teal-700 ring-teal-100" },
  archive: { get label() { return tr("labels.fileTypes.archive"); }, icon: FileArchive, tile: "bg-stone-100 text-stone-700 ring-stone-200" },
  autre: { get label() { return tr("labels.fileTypes.autre"); }, icon: FileIcon, tile: "bg-stone-100 text-stone-700 ring-stone-200" },
};
export const fileType = (t: string) => FILE_TYPES[t] ?? FILE_TYPES.autre;

export const NIVEAUX: Record<DocNiveau, { label: string; hint: string }> = {
  public: { get label() { return tr("labels.docLevels.public.label"); }, get hint() { return tr("labels.docLevels.public.hint"); } },
  interne: { get label() { return tr("labels.docLevels.interne.label"); }, get hint() { return tr("labels.docLevels.interne.hint"); } },
  confidentiel: { get label() { return tr("labels.docLevels.confidentiel.label"); }, get hint() { return tr("labels.docLevels.confidentiel.hint"); } },
  restreint: { get label() { return tr("labels.docLevels.restreint.label"); }, get hint() { return tr("labels.docLevels.restreint.hint"); } },
};

export const HISTORY_ACTIONS: Record<string, string> = {
  get creation() { return tr("labels.historyActions.creation"); },
  get modification() { return tr("labels.historyActions.modification"); },
  get soumission() { return tr("labels.historyActions.soumission"); },
  get validation() { return tr("labels.historyActions.validation"); },
  get rejet() { return tr("labels.historyActions.rejet"); },
  get archivage() { return tr("labels.historyActions.archivage"); },
  get telechargement() { return tr("labels.historyActions.telechargement"); },
  get consultation() { return tr("labels.historyActions.consultation"); },
  get nouvelle_version() { return tr("labels.historyActions.nouvelle_version"); },
  get suppression() { return tr("labels.historyActions.suppression"); },
};

// Fiche d'un document : identifiant en paramètre de requête (le chemin doit rester connu au pré-rendu, cf. publicationHref).
export const docHref = (id: string) => `/documents/fiche?id=${id}`;
