"use client";
import { tr } from "@/lib/i18n-core";
import { useMemo, useState, useRef } from "react";
import {
  Building2, Check, Copy, Eye, EyeOff, Loader2,
  MapPin, Pencil, Search, ShieldCheck, Upload, UserCheck, UserPlus, UserX, X
} from "lucide-react";
import Modal from "./Modal";
import SearchableSelect from "./SearchableSelect";
import QueryBoundary from "@/components/QueryBoundary";
import TableActionsMenu from "@/components/TableActionsMenu";
import { TablePager, usePaged } from "@/components/TablePager";
import { getErrorMessage } from "@/lib/api/client";
import { getLocale, type Locale } from "@/lib/i18n-core";
import type {
  UserEditInput, UserGroupeSanguin, UserListItem, UserSexe, UserStatut,
  UserStatutMatrimonial, UserTailleVetement, UserTypeContrat,
} from "@/lib/api/types";
import { fmtDate } from "@/lib/format";
import { can } from "@/lib/permissions";
import {
  useAssignRoles, useCreateUser, useDirectory, useMe, useRoles,
  useSetUserActive, useUpdateUser, useUserDetail,
  useSites, useDepartements, useAssignOrganization
} from "@/lib/queries";

type Person = { prenom: string; nom: string; email: string };
type ModalState =
  | null
  | { type: "create" }
  | { type: "edit"; user: UserListItem }
  | { type: "roles"; user: UserListItem }
  | { type: "organization"; user: UserListItem }
  | { type: "confirm"; kind: "deactivate" | "activate"; user: UserListItem }
  | { type: "secret"; person: Person; password: string; roleError?: string };

const STATUT: Record<UserStatut, { label: string; cls: string }> = {
  actif: { get label() { return tr("admin.users.actif"); }, cls: "bg-ok text-white" },
  inactif: { get label() { return tr("admin.users.desactive"); }, cls: "bg-muted text-white" },
  suspendu: { get label() { return tr("admin.users.suspendu"); }, cls: "bg-red-700 text-white" },
  conge: { get label() { return tr("admin.users.conge"); }, cls: "bg-accent/15 text-accent-dark" },
};

const labelCls = "mb-1 block text-[13px] font-semibold text-ink";
const Err = ({ msg }: { msg: string }) => (msg ? <div role="alert" className="border border-red-300 bg-red-50 p-3 text-sm text-red-700 rounded-lg">{msg}</div> : null);

function getNationalityOptions(locale: Locale, selectedValue: string) {
  const alphabet = Array.from({ length: 26 }, (_, index) => String.fromCharCode(65 + index));
  const localizedNames = new Intl.DisplayNames([locale], { type: "region" });
  const storedNames = new Intl.DisplayNames(["fr"], { type: "region" });
  const options = alphabet.flatMap((first) => alphabet.flatMap((second) => {
    const code = first + second;
    const value = storedNames.of(code);
    const label = localizedNames.of(code);
    return value && label && value !== code && label !== code ? [{ value, label }] : [];
  }));

  if (selectedValue && !options.some((option) => option.value === selectedValue)) {
    options.push({ value: selectedValue, label: selectedValue });
  }
  return options.sort((a, b) => a.label.localeCompare(b.label, locale));
}

export default function UsersManager() {
  const { data: me } = useMe();
  const [search, setSearch] = useState("");
  const [statut, setStatut] = useState<UserStatut | "">("");
  const [siteFilter, setSiteFilter] = useState<string>("");
  const [deptFilter, setDeptFilter] = useState<string>("");
  const [modal, setModal] = useState<ModalState>(null);

  const sitesQ = useSites();
  const deptsQ = useDepartements();
  const [apiError, setApiError] = useState("");

  // Tout le personnel est chargé (l'API pagine par 20) : recherche, filtres site/département et compteurs portent sur
  // l'ensemble des comptes ; seule l'affichage du tableau est paginé.
  const usersQ = useDirectory();
  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (usersQ.data ?? []).filter((u) => {
      if (statut && u.statut !== statut) return false;
      if (siteFilter && !u.sites?.some((x) => x.toLowerCase() === siteFilter.toLowerCase()) && !u.sites_ids?.includes(siteFilter)) return false;
      if (deptFilter && !u.departements?.some((d) => d.toLowerCase() === deptFilter.toLowerCase()) && !u.departements_ids?.includes(deptFilter)) return false;
      if (!q) return true;
      return [u.nom, u.prenom, `${u.prenom} ${u.nom}`, u.email, u.numero_de_telephone, u.fonction].some((v) => v?.toLowerCase().includes(q));
    });
  }, [usersQ.data, search, statut, siteFilter, deptFilter]);
  const usersPaged = usePaged(filteredUsers, `${search}|${statut}|${siteFilter}|${deptFilter}`);
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const assignRoles = useAssignRoles();
  const setActive = useSetUserActive();

  const open = (m: ModalState) => { setApiError(""); setModal(m); };
  const close = () => { setApiError(""); setModal(null); };
  const iconBtn = "grid size-9 place-items-center text-ink hover:bg-sand disabled:cursor-not-allowed disabled:opacity-30 rounded-md transition-colors";

  async function run(fn: () => Promise<void>) {
    setApiError("");
    try { await fn(); } catch (e) { setApiError(getErrorMessage(e)); }
  }

  return (
    <>
      <div className="card">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1">
            <Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-soft" />
            <input className="field pl-9" aria-label={tr("admin.users.rechercherUtilisateur")} placeholder={tr("admin.users.nomEMailTelephone")} value={search} onChange={(e) => { setSearch(e.target.value); }} />
          </div>
          <select className="field sm:w-44" aria-label={tr("admin.users.filtrerStatut")} value={statut} onChange={(e) => { setStatut(e.target.value as UserStatut | ""); }}>
            <option value="">{tr("admin.users.tousStatuts")}</option>
            {(Object.keys(STATUT) as UserStatut[]).map((s) => <option key={s} value={s}>{STATUT[s].label}</option>)}
          </select>

          <select className="field sm:w-44" aria-label={tr("admin.users.filtrerSite")} value={siteFilter} onChange={(e) => { setSiteFilter(e.target.value); }}>
            <option value="">{tr("admin.users.tousSites")}</option>
            {(sitesQ.data ?? []).map((s) => <option key={s.id_site} value={s.nom}>{s.nom}</option>)}
          </select>

          <select className="field sm:w-44" aria-label={tr("admin.users.filtrerDepartement")} value={deptFilter} onChange={(e) => { setDeptFilter(e.target.value); }}>
            <option value="">{tr("admin.users.tousDepartements")}</option>
            {(deptsQ.data ?? []).map((d) => <option key={d.id_departement} value={d.nom}>{d.nom}</option>)}
          </select>
          {can(me, "users.create") && <button data-gmlia="nouvel-utilisateur" className="btn" onClick={() => open({ type: "create" })}><UserPlus size={16} /> {tr("admin.users.nouvelUtilisateur")}</button>}
        </div>

        <QueryBoundary query={usersQ} empty={search || statut || siteFilter || deptFilter ? undefined : tr("admin.users.aucunCompteMoment")}>
          {() => {
            return (
              <div>
                <p aria-live="polite" className="mt-3 text-[13px] text-soft">{filteredUsers.length} {tr("admin.users.compte")}{filteredUsers.length > 1 ? "s" : ""}</p>
                <div className="mt-2 overflow-x-auto">
                  <table className="w-full min-w-[820px] text-left text-sm">
                    <thead>
                      <tr className="text-xs uppercase tracking-wider text-soft">
                        <th className="min-w-[220px] py-2 pr-3 font-semibold">{tr("admin.users.utilisateur")}</th>
                        <th className="min-w-[180px] py-2 pr-3 font-semibold">{tr("admin.users.fonction")}</th>
                        <th className="min-w-[200px] py-2 pr-3 font-semibold">{tr("admin.users.siteDepartement")}</th>
                        <th className="min-w-[160px] py-2 pr-3 font-semibold">{tr("admin.users.roles")}</th>
                        <th className="py-2 pr-3 font-semibold">{tr("admin.users.statut")}</th>
                        <th className="py-2 pr-3 font-semibold">{tr("admin.users.inscrit")}</th>
                        <th className="py-2 text-right font-semibold">{tr("admin.users.actions")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {usersPaged.pageItems
                        .map((u) => {
                        const self = u.id_utilisateur === me?.id_utilisateur;
                        const name = `${u.prenom} ${u.nom}`;
                        return (
                          <tr key={u.id_utilisateur} className="border-t border-[#e1e9f1]">
                            <td className="py-3 pr-3">
                              <div className="font-semibold">{name}{self && <span className="ml-2 text-xs font-normal text-soft">{tr("admin.users.vous")}</span>}</div>
                              <div className="text-[13px] text-soft">{u.email}</div>
                              {u.numero_de_telephone && <div className="text-xs text-soft/80">{u.numero_de_telephone}</div>}
                            </td>
                            <td className="py-3 pr-3">{u.fonction || <span className="text-soft">—</span>}</td>
                            <td className="py-3 pr-3">
                              <button
                                type="button"
                                onClick={() => open({ type: "organization", user: u })}
                                className="text-left group flex flex-col gap-0.5 rounded-lg p-1 -m-1 hover:bg-sand/60 transition-colors"
                                title={tr("admin.users.cliquerAffecterSiteDepartement")}
                              >
                                <span className="font-medium text-xs text-ink flex items-center gap-1.5 group-hover:text-accent-dark">
                                  <MapPin size={12} className="text-accent shrink-0" />
                                  {u.sites && u.sites.length > 0 ? (
                                    u.sites.join(", ")
                                  ) : (
                                    <span className="text-soft font-normal italic">{tr("admin.users.nonRattache")}</span>
                                  )}
                                </span>
                                <span className="text-[11px] text-soft flex items-center gap-1.5">
                                  <Building2 size={11} className="text-soft shrink-0" />
                                  {u.departements && u.departements.length > 0 ? (
                                    u.departements.join(", ")
                                  ) : (
                                    <span className="text-soft font-normal italic">{tr("admin.users.nonAssigne")}</span>
                                  )}
                                </span>
                              </button>
                            </td>
                            <td className="py-3 pr-3"><div className="flex flex-wrap gap-1">{u.roles.length ? u.roles.map((r) => <span key={r.id_role} className="tag bg-accent/15 text-accent-dark">{r.designation}</span>) : <span className="text-soft">{tr("admin.users.aucunRole")}</span>}</div></td>
                            <td className="py-3 pr-3"><span className={`tag ${STATUT[u.statut].cls}`}>{STATUT[u.statut].label}</span></td>
                            <td className="py-3 pr-3 text-soft">{fmtDate(u.date_joined)}</td>
                            <td className="py-3 text-right">
                              <TableActionsMenu
                                triggerLabel={tr("admin.users.actions2", { name })}
                                items={[
                                  can(me, "users.edit") && (self || can(me, "users.edit_all")) && {
                                    label: tr("admin.users.modifier"),
                                    icon: <Pencil size={15} />,
                                    onClick: () => open({ type: "edit", user: u }),
                                  },
                                  can(me, "users.edit") && {
                                    label: tr("admin.users.affecterSiteDepartement"),
                                    icon: <Building2 size={15} />,
                                    onClick: () => open({ type: "organization", user: u }),
                                  },
                                  can(me, "users.assign_role") && {
                                    label: tr("admin.users.gererRoles"),
                                    icon: <ShieldCheck size={15} />,
                                    onClick: () => open({ type: "roles", user: u }),
                                    disabled: self,
                                    disabledReason: self ? tr("admin.users.vousNePouvezPas") : undefined,
                                  },
                                  u.statut !== "actif" && can(me, "users.edit_all") && {
                                    label: tr("admin.users.reactiverCompte"),
                                    icon: <UserCheck size={15} />,
                                    onClick: () => open({ type: "confirm", kind: "activate", user: u }),
                                    variant: "success",
                                  },
                                  u.statut !== "inactif" && can(me, "users.delete") && {
                                    label: tr("admin.users.desactiverCompte"),
                                    icon: <UserX size={15} />,
                                    onClick: () => open({ type: "confirm", kind: "deactivate", user: u }),
                                    variant: "danger",
                                    disabled: self,
                                    disabledReason: self ? tr("admin.users.vousNePouvezPas2") : undefined,
                                    divider: true,
                                  },
                                ]}
                              />
                            </td>






                          </tr>
                        );
                      })}
                      {filteredUsers.length === 0 && <tr><td colSpan={7} className="py-8 text-center text-soft">{tr("admin.users.aucunCompteNeCorrespond")}</td></tr>}
                    </tbody>
                  </table>
                </div>
                <TablePager page={usersPaged.page} pages={usersPaged.pages} total={usersPaged.total} onChange={usersPaged.setPage} className="mt-3 rounded-xl border border-line" />
              </div>
            );
          }}
        </QueryBoundary>
      </div>

      <Modal
        open={modal?.type === "create"}
        onClose={close}
        title={tr("admin.users.nouvelUtilisateur")}
        subtitle={tr("admin.users.creationCompteAttributionRole")}
        icon={<UserPlus size={20} />}
        size="lg"
      >
        {modal?.type === "create" && (
          <CreateForm
            pending={createUser.isPending}
            error={apiError}
            canAssign={can(me, "users.assign_role")}
            onCancel={close}
            onSubmit={(formData, roles, password, person) => run(async () => {
              const res = await createUser.mutateAsync({ data: formData, roles });
              setModal({ type: "secret", person, password, roleError: res.roleError });
            })}
          />
        )}
      </Modal>

      <Modal
        open={modal?.type === "edit"}
        onClose={close}
        title={tr("admin.users.modifierCompte")}
        subtitle={tr("admin.users.miseJourCoordonneesStatut")}
        icon={<Pencil size={20} />}
        size="lg"
      >
        {modal?.type === "edit" && (
          <EditPanel
            id={modal.user.id_utilisateur}
            pending={updateUser.isPending}
            error={apiError}
            onCancel={close}
            onSubmit={(formData) => run(async () => {
              await updateUser.mutateAsync({ id: modal.user.id_utilisateur, data: formData });
              close();
            })}
          />
        )}
      </Modal>

      <Modal
        open={modal?.type === "roles"}
        onClose={close}
        title={modal?.type === "roles" ? tr("admin.users.roles2", { prenom: modal.user.prenom, nom: modal.user.nom }) : tr("admin.users.attributionRoles")}
        subtitle={tr("admin.users.gestionHabilitationsProfilsAcces")}
        icon={<ShieldCheck size={20} />}
        size="lg"
      >
        {modal?.type === "roles" && (
          <RolesPanel
            user={modal.user}
            pending={assignRoles.isPending}
            error={apiError}
            onCancel={close}
            onSubmit={(roles) => run(async () => {
              await assignRoles.mutateAsync({ id: modal.user.id_utilisateur, roles });
              close();
            })}
          />
        )}
      </Modal>

      <Modal
        open={modal?.type === "organization"}
        onClose={close}
        title={tr("admin.users.affecterSiteDepartement")}
        subtitle={modal?.type === "organization" ? tr("admin.users.rattachementOrganisationnel", { prenom: modal.user.prenom, nom: modal.user.nom }) : ""}
        icon={<Building2 size={20} className="text-accent" />}
        size="md"
      >
        {modal?.type === "organization" && (
          <AssignOrganizationModal
            user={modal.user}
            onCancel={close}
            onSuccess={() => {
              close();
            }}
          />
        )}
      </Modal>

      <Modal open={modal?.type === "confirm"} onClose={close} title={modal?.type === "confirm" ? (modal.kind === "deactivate" ? tr("admin.users.desactiverCompte") : tr("admin.users.reactiverCompte")) : ""}>
        {modal?.type === "confirm" && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed">
              {modal.kind === "deactivate"
                ? tr("admin.users.nePourraPlusSe", { prenom: modal.user.prenom, nom: modal.user.nom })
                : tr("admin.users.pourraNouveauSeConnecter", { prenom: modal.user.prenom, nom: modal.user.nom })}
            </p>
            {apiError && <div role="alert" className="border border-red-300 bg-red-50 p-3 text-sm text-red-700">{apiError}</div>}
            <div className="flex justify-end gap-2">
              <button className="btn-ghost !w-auto" onClick={close}>{tr("admin.users.annuler")}</button>
              <button className="btn" disabled={setActive.isPending} onClick={() => run(async () => { await setActive.mutateAsync({ id: modal.user.id_utilisateur, active: modal.kind === "activate" }); close(); })}>
                {setActive.isPending && <Loader2 size={16} className="animate-spin" />}{modal.kind === "deactivate" ? tr("admin.users.desactiver") : tr("admin.users.reactiver")}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={modal?.type === "secret"} onClose={close} title={tr("admin.users.compteCreeAvecSucces")}>
        {modal?.type === "secret" && <SecretView person={modal.person} password={modal.password} roleError={modal.roleError} onDone={close} />}
      </Modal>
    </>
  );
}

function RolePicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const q = useRoles();
  return (
    <QueryBoundary query={q} empty={tr("admin.users.aucunRoleNExiste")}>
      {(roles) => (
        <div className="max-h-52 space-y-1.5 overflow-y-auto border border-[#c5d3e0] p-3 rounded-lg bg-paper">
          {roles.map((r) => (
            <label key={r.id_role} className="flex items-start gap-2 text-sm cursor-pointer hover:text-ink">
              <input
                type="checkbox"
                className="mt-0.5 size-4 accent-[#2b66a6]"
                checked={value.includes(r.id_role)}
                onChange={(e) => onChange(e.target.checked ? [...value, r.id_role] : value.filter((x) => x !== r.id_role))}
              />
              <span>
                <b>{r.designation}</b>
                {r.description && <span className="block text-[13px] text-soft">{r.description}</span>}
              </span>
            </label>
          ))}
        </div>
      )}
    </QueryBoundary>
  );
}

// ============================================================
// CRÉATION D'UTILISATEUR (FORMULAIRE EN 3 ÉTAPES)
// ============================================================
function CreateForm({
  pending,
  error,
  canAssign,
  onSubmit,
  onCancel,
}: {
  pending: boolean;
  error: string;
  canAssign: boolean;
  onSubmit: (formData: FormData, roles: string[], password: string, person: Person) => void;
  onCancel: () => void;
}) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [localErr, setLocalErr] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Directory for supervisor dropdown
  const directoryQ = useDirectory();

  // Étape 1 : Identité & Sécurité
  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [sexe, setSexe] = useState<UserSexe>("");
  const [dateNaissance, setDateNaissance] = useState("");
  const [nationalite, setNationalite] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const locale = getLocale();
  const nationalityOptions = useMemo(
    () => getNationalityOptions(locale, nationalite),
    [locale, nationalite],
  );

  // Étape 2 : Situation personnelle, santé & sécurité
  const [statutMatrimonial, setStatutMatrimonial] = useState<UserStatutMatrimonial>("non_renseigne");
  const [nombreEnfants, setNombreEnfants] = useState("");
  const [groupeSanguin, setGroupeSanguin] = useState<UserGroupeSanguin>("inconnu");
  const [allergiesConditions, setAllergiesConditions] = useState("");
  const [contactUrgenceNom, setContactUrgenceNom] = useState("");
  const [contactUrgenceRelation, setContactUrgenceRelation] = useState("");
  const [contactUrgenceTelephone, setContactUrgenceTelephone] = useState("");
  const [adresseComplete, setAdresseComplete] = useState("");
  const [tailleVetement, setTailleVetement] = useState<UserTailleVetement>("non_renseigne");

  // Étape 3 : Poste, contrat & affectation
  const [fonction, setFonction] = useState("");
  const [telephone, setTelephone] = useState("");
  const [statut, setStatut] = useState<UserStatut>("actif");
  const [numeroCnps, setNumeroCnps] = useState("");
  const [dateEmbauche, setDateEmbauche] = useState("");
  const [typeContrat, setTypeContrat] = useState<UserTypeContrat>("non_renseigne");
  const [dateFinContrat, setDateFinContrat] = useState("");
  const [superieur, setSuperieur] = useState("");
  const [site, setSite] = useState("");
  const [departement, setDepartement] = useState("");
  const sitesQ = useSites();
  const deptsQ = useDepartements();

  // Étape 4 : Profil & Rôles
  const [formationDiplomes, setFormationDiplomes] = useState("");
  const [languesParlees, setLanguesParlees] = useState("");
  const [competences, setCompetences] = useState("");
  const [bio, setBio] = useState("");
  const [roles, setRoles] = useState<string[]>([]);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setLocalErr(tr("admin.users.photoNeDoitPas"));
        return;
      }
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
      setLocalErr("");
    }
  }

  function removePhoto() {
    setPhotoFile(null);
    setPhotoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function validateStep1() {
    if (!prenom.trim() || !nom.trim()) {
      setLocalErr(tr("admin.users.prenomNomSontObligatoires"));
      return false;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setLocalErr(tr("admin.users.veuillezRenseignerAdresseE"));
      return false;
    }
    if (!password) {
      setLocalErr(tr("admin.users.veuillezDefinirMotPasse"));
      return false;
    }
    if (password.length < 8) {
      setLocalErr(tr("admin.users.motPasseDoitComporter"));
      return false;
    }
    if (password !== passwordConfirm) {
      setLocalErr(tr("admin.users.confirmationNeCorrespondPas"));
      return false;
    }
    setLocalErr("");
    return true;
  }

  function handleNextToStep2(e: React.FormEvent) {
    e.preventDefault();
    if (validateStep1()) {
      setStep(2);
    }
  }

  function handleNextToStep3(e: React.FormEvent) {
    e.preventDefault();
    setLocalErr("");
    if (nombreEnfants && (!Number.isInteger(Number(nombreEnfants)) || Number(nombreEnfants) < 0)) {
      setLocalErr(tr("admin.users.nombreEnfantsInvalide"));
      return;
    }
    setStep(3);
  }

  function handleNextToStep4(e: React.FormEvent) {
    e.preventDefault();
    setLocalErr("");
    setStep(4);
  }

  function handleFinalSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (step !== 4) return;
    setLocalErr("");

    const fd = new FormData();
    fd.append("prenom", prenom.trim());
    fd.append("nom", nom.trim());
    fd.append("email", email.trim().toLowerCase());
    fd.append("password", password);
    fd.append("password_confirm", passwordConfirm);

    if (sexe) fd.append("sexe", sexe);
    if (dateNaissance) fd.append("date_de_naissance", dateNaissance);
    if (nationalite.trim()) fd.append("nationalite", nationalite.trim());
    fd.append("statut_matrimonial", statutMatrimonial);
    if (nombreEnfants) fd.append("nombre_enfants", nombreEnfants);
    fd.append("groupe_sanguin", groupeSanguin);
    if (allergiesConditions.trim()) fd.append("allergies_conditions", allergiesConditions.trim());
    if (contactUrgenceNom.trim()) fd.append("contact_urgence_nom", contactUrgenceNom.trim());
    if (contactUrgenceRelation.trim()) fd.append("contact_urgence_relation", contactUrgenceRelation.trim());
    if (contactUrgenceTelephone.trim()) fd.append("contact_urgence_telephone", contactUrgenceTelephone.trim());
    if (adresseComplete.trim()) fd.append("adresse_complete", adresseComplete.trim());
    fd.append("taille_vetement", tailleVetement);
    if (fonction.trim()) fd.append("fonction", fonction.trim());
    if (telephone.trim()) fd.append("numero_de_telephone", telephone.trim());
    if (statut) fd.append("statut", statut);
    if (numeroCnps.trim()) fd.append("numero_cnps", numeroCnps.trim());
    if (dateEmbauche) fd.append("date_embauche", dateEmbauche);
    fd.append("type_contrat", typeContrat);
    if (dateFinContrat) fd.append("date_fin_contrat", dateFinContrat);
    if (site) fd.append("site", site);
    if (departement) fd.append("departement", departement);
    if (superieur) fd.append("superieur", superieur);
    if (formationDiplomes.trim()) fd.append("formation_diplomes", formationDiplomes.trim());
    if (languesParlees.trim()) fd.append("langues_parlees", languesParlees.trim());
    if (competences.trim()) fd.append("competences", competences.trim());
    if (bio.trim()) fd.append("bio", bio.trim());
    if (photoFile) fd.append("photo_profil", photoFile);

    onSubmit(fd, roles, password, { prenom: prenom.trim(), nom: nom.trim(), email: email.trim() });
  }

  return (
    <div className="space-y-4">
      {/* Wizard Step Indicator */}
      <div className="w-full pb-2">
        <div className="flex items-center justify-between text-xs font-medium text-soft mb-2">
          <span className={step === 1 ? "font-semibold text-ink" : step > 1 ? "text-emerald-700 font-medium" : "text-soft"}>
            {tr("admin.users.n1IdentiteMotPasse")}
          </span>
          <span className={step === 2 ? "font-semibold text-ink" : step > 2 ? "text-emerald-700 font-medium" : "text-soft"}>
            {tr("admin.users.n2InfosPersonnelles")}
          </span>
          <span className={step === 3 ? "font-semibold text-ink" : step > 3 ? "text-emerald-700 font-medium" : "text-soft"}>
            {tr("admin.users.n3PosteOrganisation")}
          </span>
          <span className={step === 4 ? "font-semibold text-ink" : "text-soft"}>
            {tr("admin.users.n4ProfilRoles")}
          </span>
        </div>
        <div className="h-1.5 w-full bg-line rounded-full overflow-hidden">
          <div
            className="h-full bg-accent transition-all duration-300"
            style={{ width: `${step * 25}%` }}
          />
        </div>
      </div>

      <Err msg={localErr || error} />

      {step === 1 && (
        <form key="create-user-form-1" onSubmit={handleNextToStep2} noValidate className="flex flex-col gap-3.5">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="prenom" className={labelCls}>{tr("admin.users.prenom")}</label>
              <input id="prenom" value={prenom} onChange={(e) => setPrenom(e.target.value)} className="field" required autoComplete="off" placeholder={tr("admin.users.jean")} />
            </div>
            <div>
              <label htmlFor="nom" className={labelCls}>{tr("admin.users.nom")}</label>
              <input id="nom" value={nom} onChange={(e) => setNom(e.target.value)} className="field" required autoComplete="off" placeholder={tr("admin.users.dupont")} />
            </div>
          </div>

          <div>
            <label htmlFor="email" className={labelCls}>{tr("admin.users.adresseEMailProfessionnelle")}</label>
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" required placeholder="j.dupont@entreprise.com" autoComplete="off" />
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="sexe" className={labelCls}>{tr("admin.users.sexeGenre")}</label>
              <select id="sexe" value={sexe} onChange={(e) => setSexe(e.target.value as "" | "M" | "F" | "A")} className="field">
                <option value="">{tr("admin.users.nonSpecifie")}</option>
                <option value="M">{tr("admin.users.masculinM")}</option>
                <option value="F">{tr("admin.users.femininF")}</option>
                <option value="A">{tr("admin.users.autre")}</option>
              </select>
            </div>
            <div>
              <label htmlFor="date_naissance" className={labelCls}>{tr("admin.users.dateNaissance")}</label>
              <input id="date_naissance" type="date" value={dateNaissance} onChange={(e) => setDateNaissance(e.target.value)} className="field" />
            </div>
          </div>
          <div>
            <SearchableSelect
              id="nationalite"
              label={tr("admin.users.nationalite")}
              options={nationalityOptions}
              value={nationalite}
              onChange={setNationalite}
              placeholder={tr("admin.users.selectionnerNationalite")}
              searchPlaceholder={tr("admin.users.rechercherNationalite")}
              clearable
            />
          </div>

          <div className="rounded-lg border border-accent/40 bg-accent/5 p-3.5 space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-accent-dark">
              {tr("admin.users.securiteCompteMotPasse")}
            </div>
            <p className="text-xs text-soft leading-relaxed">
              {tr("admin.users.vousDefinissezMotPasse")}
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="create_password" className={labelCls}>{tr("admin.users.motPasseInitial")}</label>
                <div className="relative">
                  <input
                    id="create_password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="field pr-10"
                    required
                    placeholder={tr("admin.users.min8Caracteres")}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-soft hover:text-ink"
                    onClick={() => setShowPassword(!showPassword)}
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="create_password_confirm" className={labelCls}>{tr("admin.users.confirmerMotPasse")}</label>
                <div className="relative">
                  <input
                    id="create_password_confirm"
                    type={showConfirm ? "text" : "password"}
                    value={passwordConfirm}
                    onChange={(e) => setPasswordConfirm(e.target.value)}
                    className="field pr-10"
                    required
                    placeholder={tr("admin.users.repetezMotPasse")}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-soft hover:text-ink"
                    onClick={() => setShowConfirm(!showConfirm)}
                    tabIndex={-1}
                  >
                    {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-line">
            <button type="button" className="btn-ghost !w-auto" onClick={onCancel}>{tr("admin.users.annuler")}</button>
            <button key="btn-create-step-1" type="button" onClick={handleNextToStep2} className="btn !w-auto">{tr("admin.users.continuerVersInfosPersonnelles")}</button>
          </div>
        </form>
      )}

      {step === 2 && (
        <form key="create-user-form-2" onSubmit={handleNextToStep3} noValidate className="flex flex-col gap-3.5">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="statut_matrimonial" className={labelCls}>{tr("admin.users.statutMatrimonial")}</label>
              <select id="statut_matrimonial" value={statutMatrimonial} onChange={(e) => setStatutMatrimonial(e.target.value as UserStatutMatrimonial)} className="field">
                <option value="non_renseigne">{tr("admin.users.nonRenseigne")}</option>
                <option value="celibataire">{tr("admin.users.celibataire")}</option>
                <option value="marie">{tr("admin.users.marie")}</option>
                <option value="divorce">{tr("admin.users.divorce")}</option>
                <option value="veuf">{tr("admin.users.veuf")}</option>
                <option value="union_libre">{tr("admin.users.unionLibre")}</option>
              </select>
            </div>
            <div>
              <label htmlFor="nombre_enfants" className={labelCls}>{tr("admin.users.nombreEnfants")}</label>
              <input id="nombre_enfants" type="number" min="0" step="1" value={nombreEnfants} onChange={(e) => setNombreEnfants(e.target.value)} className="field" />
            </div>
            <div>
              <label htmlFor="groupe_sanguin" className={labelCls}>{tr("admin.users.groupeSanguin")}</label>
              <select id="groupe_sanguin" value={groupeSanguin} onChange={(e) => setGroupeSanguin(e.target.value as UserGroupeSanguin)} className="field">
                <option value="inconnu">{tr("admin.users.inconnu")}</option>
                {(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const).map((group) => (
                  <option key={group} value={group}>{group}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="taille_vetement" className={labelCls}>{tr("admin.users.tailleVetement")}</label>
              <select id="taille_vetement" value={tailleVetement} onChange={(e) => setTailleVetement(e.target.value as UserTailleVetement)} className="field">
                <option value="non_renseigne">{tr("admin.users.nonRenseigne")}</option>
                {(["XS", "S", "M", "L", "XL", "XXL"] as const).map((size) => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="contact_urgence_nom" className={labelCls}>{tr("admin.users.contactUrgenceNom")}</label>
              <input id="contact_urgence_nom" value={contactUrgenceNom} onChange={(e) => setContactUrgenceNom(e.target.value)} className="field" />
            </div>
            <div>
              <label htmlFor="contact_urgence_relation" className={labelCls}>{tr("admin.users.contactUrgenceLien")}</label>
              <input id="contact_urgence_relation" value={contactUrgenceRelation} onChange={(e) => setContactUrgenceRelation(e.target.value)} className="field" />
            </div>
            <div>
              <label htmlFor="contact_urgence_telephone" className={labelCls}>{tr("admin.users.contactUrgenceTelephone")}</label>
              <input id="contact_urgence_telephone" type="tel" value={contactUrgenceTelephone} onChange={(e) => setContactUrgenceTelephone(e.target.value)} className="field" />
            </div>
            <div>
              <label htmlFor="adresse_complete" className={labelCls}>{tr("admin.users.adresseComplete")}</label>
              <textarea id="adresse_complete" value={adresseComplete} onChange={(e) => setAdresseComplete(e.target.value)} rows={2} className="field resize-none" />
            </div>
          </div>

          <div>
            <label htmlFor="allergies_conditions" className={labelCls}>{tr("admin.users.allergiesConditions")}</label>
            <textarea id="allergies_conditions" value={allergiesConditions} onChange={(e) => setAllergiesConditions(e.target.value)} rows={2} className="field resize-none" />
          </div>

          <div className="flex justify-between gap-2 pt-2 border-t border-line">
            <button type="button" className="btn-ghost !w-auto" onClick={() => setStep(1)}>{tr("admin.users.retourIdentite")}</button>
            <div className="flex gap-2">
              <button type="button" className="btn-ghost !w-auto" onClick={onCancel}>{tr("admin.users.annuler")}</button>
              <button type="submit" className="btn !w-auto">{tr("admin.users.continuerVersPoste")}</button>
            </div>
          </div>
        </form>
      )}

      {step === 3 && (
        <form key="create-user-form-3" onSubmit={handleNextToStep4} noValidate className="flex flex-col gap-3.5">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="fonction" className={labelCls}>{tr("admin.users.fonctionIntitulePoste")}</label>
              <input id="fonction" value={fonction} onChange={(e) => setFonction(e.target.value)} className="field" placeholder={tr("admin.users.exChefProjetDeveloppeur")} />
            </div>
            <div>
              <label htmlFor="telephone" className={labelCls}>{tr("admin.users.numeroTelephone")}</label>
              <input id="telephone" type="tel" value={telephone} onChange={(e) => setTelephone(e.target.value)} className="field" placeholder="ex: +237 695 12 34 56" />
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="numero_cnps" className={labelCls}>{tr("admin.users.numeroCnps")}</label>
              <input id="numero_cnps" value={numeroCnps} onChange={(e) => setNumeroCnps(e.target.value)} className="field" />
            </div>
            <div>
              <label htmlFor="type_contrat" className={labelCls}>{tr("admin.users.typeContrat")}</label>
              <select id="type_contrat" value={typeContrat} onChange={(e) => setTypeContrat(e.target.value as UserTypeContrat)} className="field">
                <option value="non_renseigne">{tr("admin.users.nonRenseigne")}</option>
                <option value="cdi">CDI</option>
                <option value="cdd">CDD</option>
                <option value="stage">{tr("admin.users.stage")}</option>
                <option value="freelance">{tr("admin.users.freelance")}</option>
                <option value="interim">{tr("admin.users.interim")}</option>
                <option value="apprentissage">{tr("admin.users.apprentissage")}</option>
              </select>
            </div>
            <div>
              <label htmlFor="date_embauche" className={labelCls}>{tr("admin.users.dateEmbauche")}</label>
              <input id="date_embauche" type="date" value={dateEmbauche} onChange={(e) => setDateEmbauche(e.target.value)} className="field" />
            </div>
            <div>
              <label htmlFor="date_fin_contrat" className={labelCls}>{tr("admin.users.dateFinContrat")}</label>
              <input id="date_fin_contrat" type="date" value={dateFinContrat} onChange={(e) => setDateFinContrat(e.target.value)} className="field" />
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="statut" className={labelCls}>{tr("admin.users.statutInitialCompte")}</label>
              <select id="statut" value={statut} onChange={(e) => setStatut(e.target.value as UserStatut)} className="field">
                <option value="actif">{tr("admin.users.actifAccesAutorise")}</option>
                <option value="inactif">{tr("admin.users.desactive")}</option>
                <option value="conge">{tr("admin.users.conge")}</option>
                <option value="suspendu">{tr("admin.users.suspendu")}</option>
              </select>
            </div>

            <div>
              <SearchableSelect
                id="site"
                label={tr("admin.users.siteAffectation")}
                options={(sitesQ.data ?? []).map((s) => ({
                  value: s.id_site,
                  label: s.nom,
                  sublabel: [s.type_site, s.role].filter(Boolean).join(" · "),
                }))}
                value={site}
                onChange={(val) => {
                  setSite(val);
                  if (val && departement) {
                    const d = (deptsQ.data ?? []).find((x) => x.id_departement === departement);
                    if (d && d.site && d.site !== val) setDepartement("");
                  }
                }}
                placeholder={tr("admin.users.selectionnerSite")}
                searchPlaceholder={tr("admin.users.rechercherSite")}
                clearable
              />
            </div>

            <div>
              <SearchableSelect
                id="departement"
                label={tr("admin.users.departementRattachement")}
                options={(deptsQ.data ?? [])
                  .filter((d) => !site || !d.site || d.site === site)
                  .map((d) => ({
                    value: d.id_departement,
                    label: d.nom,
                    sublabel: d.site_nom ? tr("admin.users.site", { site_nom: d.site_nom }) : undefined,
                  }))}
                value={departement}
                onChange={(val) => {
                  setDepartement(val);
                  if (val && !site) {
                    const d = (deptsQ.data ?? []).find((x) => x.id_departement === val);
                    if (d && d.site) setSite(d.site);
                  }
                }}
                placeholder={tr("admin.users.selectionnerDepartement")}
                searchPlaceholder={tr("admin.users.rechercherDepartement")}
                clearable
              />
            </div>

            <div>
              <SearchableSelect
                id="superieur"
                label={tr("admin.users.superieurHierarchiqueResponsable")}
                options={(directoryQ.data ?? []).map((u) => ({
                  value: u.id_utilisateur,
                  label: `${u.prenom} ${u.nom}`.trim(),
                  sublabel: [u.fonction, u.email].filter(Boolean).join(" · "),
                }))}
                value={superieur}
                onChange={(val) => setSuperieur(val)}
                placeholder={tr("admin.users.aucunSuperieurHierarchique")}
                searchPlaceholder={tr("admin.users.rechercherCollaborateurNomEmail")}
                clearable
              />
            </div>
          </div>

          <div className="flex justify-between gap-2 pt-2 border-t border-line">
            <button type="button" className="btn-ghost !w-auto" onClick={() => setStep(2)}>{tr("admin.users.retourInfosPersonnelles")}</button>
            <div className="flex gap-2">
              <button type="button" className="btn-ghost !w-auto" onClick={onCancel}>{tr("admin.users.annuler")}</button>
              <button key="btn-create-step-3" type="button" onClick={() => setStep(4)} className="btn !w-auto">{tr("admin.users.continuerVersProfil")}</button>
            </div>
          </div>
        </form>
      )}

      {step === 4 && (
        <form key="create-user-form-4" onSubmit={handleFinalSubmit} noValidate className="flex flex-col gap-3.5">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="formation_diplomes" className={labelCls}>{tr("admin.users.formationDiplomes")}</label>
              <textarea id="formation_diplomes" value={formationDiplomes} onChange={(e) => setFormationDiplomes(e.target.value)} rows={2} className="field resize-none" />
            </div>
            <div>
              <label htmlFor="langues_parlees" className={labelCls}>{tr("admin.users.languesParlees")}</label>
              <input id="langues_parlees" value={languesParlees} onChange={(e) => setLanguesParlees(e.target.value)} className="field" placeholder={tr("admin.users.exLanguesParlees")} />
            </div>
          </div>

          <div>
            <label htmlFor="competences" className={labelCls}>{tr("admin.users.competences")}</label>
            <textarea
              id="competences"
              value={competences}
              onChange={(e) => setCompetences(e.target.value)}
              rows={2}
              className="field resize-none"
              placeholder={tr("admin.users.exGestionProjetDroit")}
            />
          </div>

          <div>
            <label htmlFor="bio" className={labelCls}>{tr("admin.users.presentationBiographie")}</label>
            <textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={2}
              className="field resize-none"
              placeholder={tr("admin.users.presentationSuccinteParcoursProfessionnel")}
            />
          </div>

          {/* Photo de profil */}
          <div>
            <label className={labelCls}>{tr("admin.users.photoProfilOptionnelle")}</label>
            <div className="flex items-center gap-3">
              {photoPreview ? (
                <div className="relative size-14 shrink-0 rounded-full overflow-hidden border border-line">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photoPreview} alt={tr("admin.users.apercu")} className="size-full object-cover" />
                  <button
                    type="button"
                    onClick={removePhoto}
                    className="absolute inset-0 bg-ink/50 text-white flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity"
                    title={tr("admin.users.supprimerPhoto")}
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <div className="size-14 shrink-0 rounded-full bg-sand border border-line flex items-center justify-center text-soft">
                  <Upload size={18} />
                </div>
              )}
              <div className="flex-1">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoChange}
                  className="text-xs text-soft file:mr-2 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-sand file:text-ink hover:file:bg-line cursor-pointer"
                />
                <p className="text-[11px] text-soft mt-1">{tr("admin.users.formatsAcceptesJpgPng")}</p>
              </div>
            </div>
          </div>

          {canAssign && (
            <div>
              <span className={labelCls}>{tr("admin.users.attributionRolesHabilitations")}</span>
              <RolePicker value={roles} onChange={setRoles} />
            </div>
          )}

          <div className="flex justify-between gap-2 pt-2 border-t border-line">
            <button type="button" className="btn-ghost !w-auto" onClick={() => setStep(3)}>{tr("admin.users.retourPoste")}</button>
            <div className="flex gap-2">
              <button type="button" className="btn-ghost !w-auto" onClick={onCancel}>{tr("admin.users.annuler")}</button>
              <button type="submit" className="btn !w-auto" disabled={pending}>
                {pending && <Loader2 size={16} className="animate-spin" />}{tr("admin.users.creerCollaborateur")}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}

// ============================================================
// MODIFICATION D'UTILISATEUR (FORMULAIRE EN 4 ÉTAPES)
// ============================================================
function EditPanel({
  id,
  pending,
  error,
  onSubmit,
  onCancel,
}: {
  id: string;
  pending: boolean;
  error: string;
  onSubmit: (formData: UserEditInput | FormData) => void;
  onCancel: () => void;
}) {
  const q = useUserDetail(id);
  const directoryQ = useDirectory();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [localErr, setLocalErr] = useState("");

  // Champs modifiables
  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [sexe, setSexe] = useState<"" | "M" | "F" | "A">("");
  const [dateNaissance, setDateNaissance] = useState("");
  const [nationalite, setNationalite] = useState("");
  const [telephone, setTelephone] = useState("");
  const [statutMatrimonial, setStatutMatrimonial] = useState<UserStatutMatrimonial>("non_renseigne");
  const [nombreEnfants, setNombreEnfants] = useState("");
  const [groupeSanguin, setGroupeSanguin] = useState<UserGroupeSanguin>("inconnu");
  const [allergiesConditions, setAllergiesConditions] = useState("");
  const [contactUrgenceNom, setContactUrgenceNom] = useState("");
  const [contactUrgenceRelation, setContactUrgenceRelation] = useState("");
  const [contactUrgenceTelephone, setContactUrgenceTelephone] = useState("");
  const [adresseComplete, setAdresseComplete] = useState("");
  const [tailleVetement, setTailleVetement] = useState<UserTailleVetement>("non_renseigne");
  const [fonction, setFonction] = useState("");
  const [statut, setStatut] = useState<UserStatut>("actif");
  const [numeroCnps, setNumeroCnps] = useState("");
  const [dateEmbauche, setDateEmbauche] = useState("");
  const [typeContrat, setTypeContrat] = useState<UserTypeContrat>("non_renseigne");
  const [dateFinContrat, setDateFinContrat] = useState("");
  const [superieur, setSuperieur] = useState("");
  const [site, setSite] = useState("");
  const [departement, setDepartement] = useState("");
  const sitesQ = useSites();
  const deptsQ = useDepartements();
  const [competences, setCompetences] = useState("");
  const [bio, setBio] = useState("");
  const [formationDiplomes, setFormationDiplomes] = useState("");
  const [languesParlees, setLanguesParlees] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const locale = getLocale();
  const nationalityOptions = useMemo(
    () => getNationalityOptions(locale, nationalite),
    [locale, nationalite],
  );

  // Initialisation à partir des données chargées
  if (q.data && !initialized) {
    const u = q.data;
    setPrenom(u.prenom || "");
    setNom(u.nom || "");
    setEmail(u.email || "");
    setSexe(u.sexe || "");
    setDateNaissance(u.date_de_naissance || "");
    setNationalite(u.nationalite || "");
    setTelephone(u.numero_de_telephone || "");
    setStatutMatrimonial(u.statut_matrimonial || "non_renseigne");
    setNombreEnfants(u.nombre_enfants != null ? String(u.nombre_enfants) : "");
    setGroupeSanguin(u.groupe_sanguin || "inconnu");
    setAllergiesConditions(u.allergies_conditions || "");
    setContactUrgenceNom(u.contact_urgence_nom || "");
    setContactUrgenceRelation(u.contact_urgence_relation || "");
    setContactUrgenceTelephone(u.contact_urgence_telephone || "");
    setAdresseComplete(u.adresse_complete || "");
    setTailleVetement(u.taille_vetement || "non_renseigne");
    setFonction(u.fonction || "");
    setStatut(u.statut || "actif");
    setNumeroCnps(u.numero_cnps || "");
    setDateEmbauche(u.date_embauche || "");
    setTypeContrat(u.type_contrat || "non_renseigne");
    setDateFinContrat(u.date_fin_contrat || "");
    setSuperieur(u.superieur || "");
    setSite(u.site_id || u.sites_ids?.[0] || "");
    setDepartement(u.departement_id || u.departements_ids?.[0] || "");
    setCompetences(u.competences || "");
    setBio(u.bio || "");
    setFormationDiplomes(u.formation_diplomes || "");
    setLanguesParlees(u.langues_parlees || "");
    if (u.photo_profil) setPhotoPreview(u.photo_profil);
    setInitialized(true);
  }

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setLocalErr(tr("admin.users.photoNeDoitPas"));
        return;
      }
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
      setLocalErr("");
    }
  }

  function validateStep1() {
    if (!prenom.trim() || !nom.trim()) {
      setLocalErr(tr("admin.users.prenomNomSontObligatoires"));
      return false;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setLocalErr(tr("admin.users.adresseEMailInvalide"));
      return false;
    }
    setLocalErr("");
    return true;
  }

  function handleNext(e: React.FormEvent) {
    e.preventDefault();
    if (validateStep1()) {
      setStep(2);
    }
  }

  function handleNextToStep3(e: React.FormEvent) {
    e.preventDefault();
    if (nombreEnfants && (!Number.isInteger(Number(nombreEnfants)) || Number(nombreEnfants) < 0)) {
      setLocalErr(tr("admin.users.nombreEnfantsInvalide"));
      return;
    }
    setLocalErr("");
    setStep(3);
  }

  function handleFinalSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLocalErr("");
    const currentUser = q.data;
    if (!currentUser) {
      setLocalErr(tr("admin.users.profilIndisponible"));
      return;
    }

    const payload: UserEditInput = {
      prenom: prenom.trim(),
      nom: nom.trim(),
      email: email.trim().toLowerCase(),
      sexe,
      nationalite: nationalite.trim(),
      numero_de_telephone: telephone.trim(),
      taille_vetement: tailleVetement,
      fonction: fonction.trim(),
      date_embauche: dateEmbauche || null,
      type_contrat: typeContrat,
      date_fin_contrat: dateFinContrat || null,
      statut,
      superieur: superieur || null,
      site: site || null,
      departement: departement || null,
      formation_diplomes: formationDiplomes.trim(),
      langues_parlees: languesParlees.trim(),
      competences: competences.trim(),
      bio: bio.trim(),
    };
    if ("date_de_naissance" in currentUser) payload.date_de_naissance = dateNaissance || null;
    if ("statut_matrimonial" in currentUser) payload.statut_matrimonial = statutMatrimonial;
    if ("nombre_enfants" in currentUser) payload.nombre_enfants = nombreEnfants ? Number(nombreEnfants) : 0;
    if ("groupe_sanguin" in currentUser) payload.groupe_sanguin = groupeSanguin;
    if ("allergies_conditions" in currentUser) payload.allergies_conditions = allergiesConditions.trim();
    if ("contact_urgence_nom" in currentUser) payload.contact_urgence_nom = contactUrgenceNom.trim();
    if ("contact_urgence_relation" in currentUser) payload.contact_urgence_relation = contactUrgenceRelation.trim();
    if ("contact_urgence_telephone" in currentUser) payload.contact_urgence_telephone = contactUrgenceTelephone.trim();
    if ("adresse_complete" in currentUser) payload.adresse_complete = adresseComplete.trim();
    if ("numero_cnps" in currentUser) payload.numero_cnps = numeroCnps.trim() || null;

    if (photoFile) {
      const fd = new FormData();
      Object.entries(payload).forEach(([key, value]) => {
        if (value !== undefined) fd.append(key, value == null ? "" : String(value));
      });
      fd.append("photo_profil", photoFile);
      onSubmit(fd);
    } else {
      onSubmit(payload);
    }
  }

  return (
    <QueryBoundary query={q}>
      {(user) => (
        <div className="space-y-4">
          {/* Step Indicator */}
          <div className="w-full pb-2">
            <div className="flex items-center justify-between text-xs font-medium text-soft mb-2">
              <span className={step === 1 ? "font-semibold text-ink" : "text-emerald-700 font-medium"}>
                {tr("admin.users.n1IdentiteCoordonnees")}
              </span>
              <span className={step === 2 ? "font-semibold text-ink" : step > 2 ? "text-emerald-700 font-medium" : "text-soft"}>
                {tr("admin.users.n2InfosPersonnelles")}
              </span>
              <span className={step === 3 ? "font-semibold text-ink" : step > 3 ? "text-emerald-700 font-medium" : "text-soft"}>
                {tr("admin.users.n3PosteOrganisation")}
              </span>
              <span className={step === 4 ? "font-semibold text-ink" : "text-soft"}>
                {tr("admin.users.n4ProfilRoles")}
              </span>
            </div>
            <div className="h-1.5 w-full bg-line rounded-full overflow-hidden">
              <div
                className="h-full bg-accent transition-all duration-300"
                style={{ width: `${step * 25}%` }}
              />
            </div>
          </div>

          <Err msg={localErr || error} />

          {step === 1 ? (
            <form key="edit-user-form-1" onSubmit={handleNext} noValidate className="flex flex-col gap-3.5">
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="edit_prenom" className={labelCls}>{tr("admin.users.prenom")}</label>
                  <input id="edit_prenom" value={prenom} onChange={(e) => setPrenom(e.target.value)} className="field" required />
                </div>
                <div>
                  <label htmlFor="edit_nom" className={labelCls}>{tr("admin.users.nom")}</label>
                  <input id="edit_nom" value={nom} onChange={(e) => setNom(e.target.value)} className="field" required />
                </div>
              </div>

              <div>
                <label htmlFor="edit_email" className={labelCls}>{tr("admin.users.adresseEMailProfessionnelle2")}</label>
                <input id="edit_email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" required />
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="edit_sexe" className={labelCls}>{tr("admin.users.sexeGenre")}</label>
                  <select id="edit_sexe" value={sexe} onChange={(e) => setSexe(e.target.value as "" | "M" | "F" | "A")} className="field">
                    <option value="">{tr("admin.users.nonSpecifie")}</option>
                    <option value="M">{tr("admin.users.masculinM")}</option>
                    <option value="F">{tr("admin.users.femininF")}</option>
                    <option value="A">{tr("admin.users.autre")}</option>
                  </select>
                </div>
                {"date_de_naissance" in user && (
                  <div>
                    <label htmlFor="edit_date_naissance" className={labelCls}>{tr("admin.users.dateNaissance")}</label>
                    <input id="edit_date_naissance" type="date" value={dateNaissance} onChange={(e) => setDateNaissance(e.target.value)} className="field" />
                  </div>
                )}
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="edit_telephone" className={labelCls}>{tr("admin.users.telephone")}</label>
                  <input id="edit_telephone" type="tel" value={telephone} onChange={(e) => setTelephone(e.target.value)} className="field" />
                </div>
                <SearchableSelect
                  id="edit_nationalite"
                  label={tr("admin.users.nationalite")}
                  options={nationalityOptions}
                  value={nationalite}
                  onChange={setNationalite}
                  placeholder={tr("admin.users.selectionnerNationalite")}
                  searchPlaceholder={tr("admin.users.rechercherNationalite")}
                  clearable
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-line">
                <button type="button" className="btn-ghost !w-auto" onClick={onCancel}>{tr("admin.users.annuler")}</button>
                <button key="btn-edit-step-1" type="button" onClick={handleNext} className="btn !w-auto">{tr("admin.users.continuerVersInfosPersonnelles")}</button>
              </div>
            </form>
          ) : step === 2 ? (
            <form key="edit-user-form-2" onSubmit={handleNextToStep3} noValidate className="flex flex-col gap-3.5">
              <div className="grid gap-3.5 sm:grid-cols-2">
                {"statut_matrimonial" in user && <div>
                  <label htmlFor="edit_statut_matrimonial" className={labelCls}>{tr("admin.users.statutMatrimonial")}</label>
                  <select id="edit_statut_matrimonial" value={statutMatrimonial} onChange={(e) => setStatutMatrimonial(e.target.value as UserStatutMatrimonial)} className="field">
                    <option value="non_renseigne">{tr("admin.users.nonRenseigne")}</option>
                    <option value="celibataire">{tr("admin.users.celibataire")}</option>
                    <option value="marie">{tr("admin.users.marie")}</option>
                    <option value="divorce">{tr("admin.users.divorce")}</option>
                    <option value="veuf">{tr("admin.users.veuf")}</option>
                    <option value="union_libre">{tr("admin.users.unionLibre")}</option>
                  </select>
                </div>}
                {"nombre_enfants" in user && <div>
                  <label htmlFor="edit_nombre_enfants" className={labelCls}>{tr("admin.users.nombreEnfants")}</label>
                  <input id="edit_nombre_enfants" type="number" min="0" step="1" value={nombreEnfants} onChange={(e) => setNombreEnfants(e.target.value)} className="field" />
                </div>}
                {"groupe_sanguin" in user && <div>
                  <label htmlFor="edit_groupe_sanguin" className={labelCls}>{tr("admin.users.groupeSanguin")}</label>
                  <select id="edit_groupe_sanguin" value={groupeSanguin} onChange={(e) => setGroupeSanguin(e.target.value as UserGroupeSanguin)} className="field">
                    <option value="inconnu">{tr("admin.users.inconnu")}</option>
                    {(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const).map((group) => (
                      <option key={group} value={group}>{group}</option>
                    ))}
                  </select>
                </div>}
                <div>
                  <label htmlFor="edit_taille_vetement" className={labelCls}>{tr("admin.users.tailleVetement")}</label>
                  <select id="edit_taille_vetement" value={tailleVetement} onChange={(e) => setTailleVetement(e.target.value as UserTailleVetement)} className="field">
                    <option value="non_renseigne">{tr("admin.users.nonRenseigne")}</option>
                    {(["XS", "S", "M", "L", "XL", "XXL"] as const).map((size) => (
                      <option key={size} value={size}>{size}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                {"contact_urgence_nom" in user && <div>
                  <label htmlFor="edit_contact_urgence_nom" className={labelCls}>{tr("admin.users.contactUrgenceNom")}</label>
                  <input id="edit_contact_urgence_nom" value={contactUrgenceNom} onChange={(e) => setContactUrgenceNom(e.target.value)} className="field" />
                </div>}
                {"contact_urgence_relation" in user && <div>
                  <label htmlFor="edit_contact_urgence_relation" className={labelCls}>{tr("admin.users.contactUrgenceLien")}</label>
                  <input id="edit_contact_urgence_relation" value={contactUrgenceRelation} onChange={(e) => setContactUrgenceRelation(e.target.value)} className="field" />
                </div>}
                {"contact_urgence_telephone" in user && <div>
                  <label htmlFor="edit_contact_urgence_telephone" className={labelCls}>{tr("admin.users.contactUrgenceTelephone")}</label>
                  <input id="edit_contact_urgence_telephone" type="tel" value={contactUrgenceTelephone} onChange={(e) => setContactUrgenceTelephone(e.target.value)} className="field" />
                </div>}
                {"adresse_complete" in user && <div>
                  <label htmlFor="edit_adresse_complete" className={labelCls}>{tr("admin.users.adresseComplete")}</label>
                  <textarea id="edit_adresse_complete" value={adresseComplete} onChange={(e) => setAdresseComplete(e.target.value)} rows={2} className="field resize-none" />
                </div>}
              </div>

              {"allergies_conditions" in user && (
                <div>
                  <label htmlFor="edit_allergies_conditions" className={labelCls}>{tr("admin.users.allergiesConditions")}</label>
                  <textarea id="edit_allergies_conditions" value={allergiesConditions} onChange={(e) => setAllergiesConditions(e.target.value)} rows={2} className="field resize-none" />
                </div>
              )}

              <div className="flex justify-between gap-2 pt-2 border-t border-line">
                <button type="button" className="btn-ghost !w-auto" onClick={() => setStep(1)}>{tr("admin.users.retourIdentite")}</button>
                <div className="flex gap-2">
                  <button type="button" className="btn-ghost !w-auto" onClick={onCancel}>{tr("admin.users.annuler")}</button>
                  <button type="submit" className="btn !w-auto">{tr("admin.users.continuerVersPoste")}</button>
                </div>
              </div>
            </form>
          ) : step === 3 ? (
            <form key="edit-user-form-3" onSubmit={(e) => { e.preventDefault(); setStep(4); }} noValidate className="flex flex-col gap-3.5">
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="edit_fonction" className={labelCls}>{tr("admin.users.fonctionPoste")}</label>
                  <input id="edit_fonction" value={fonction} onChange={(e) => setFonction(e.target.value)} className="field" />
                </div>
                <div>
                  <label htmlFor="edit_statut" className={labelCls}>{tr("admin.users.statut")}</label>
                  <select id="edit_statut" value={statut} onChange={(e) => setStatut(e.target.value as UserStatut)} className="field">
                    <option value="actif">{tr("admin.users.actif")}</option>
                    <option value="inactif">{tr("admin.users.desactive")}</option>
                    <option value="conge">{tr("admin.users.conge")}</option>
                    <option value="suspendu">{tr("admin.users.suspendu")}</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                {"numero_cnps" in user && <div>
                  <label htmlFor="edit_numero_cnps" className={labelCls}>{tr("admin.users.numeroCnps")}</label>
                  <input id="edit_numero_cnps" value={numeroCnps} onChange={(e) => setNumeroCnps(e.target.value)} className="field" />
                </div>}
                <div>
                  <label htmlFor="edit_type_contrat" className={labelCls}>{tr("admin.users.typeContrat")}</label>
                  <select id="edit_type_contrat" value={typeContrat} onChange={(e) => setTypeContrat(e.target.value as UserTypeContrat)} className="field">
                    <option value="non_renseigne">{tr("admin.users.nonRenseigne")}</option>
                    <option value="cdi">CDI</option>
                    <option value="cdd">CDD</option>
                    <option value="stage">{tr("admin.users.stage")}</option>
                    <option value="freelance">{tr("admin.users.freelance")}</option>
                    <option value="interim">{tr("admin.users.interim")}</option>
                    <option value="apprentissage">{tr("admin.users.apprentissage")}</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="edit_date_embauche" className={labelCls}>{tr("admin.users.dateEmbauche")}</label>
                  <input id="edit_date_embauche" type="date" value={dateEmbauche} onChange={(e) => setDateEmbauche(e.target.value)} className="field" />
                </div>
                <div>
                  <label htmlFor="edit_date_fin_contrat" className={labelCls}>{tr("admin.users.dateFinContrat")}</label>
                  <input id="edit_date_fin_contrat" type="date" value={dateFinContrat} onChange={(e) => setDateFinContrat(e.target.value)} className="field" />
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <SearchableSelect
                    id="edit_site"
                    label={tr("admin.users.siteAffectation")}
                    options={(sitesQ.data ?? []).map((s) => ({
                      value: s.id_site,
                      label: s.nom,
                      sublabel: [s.type_site, s.role].filter(Boolean).join(" · "),
                    }))}
                    value={site}
                    onChange={(val) => {
                      setSite(val);
                      if (val && departement) {
                        const d = (deptsQ.data ?? []).find((x) => x.id_departement === departement);
                        if (d && d.site && d.site !== val) setDepartement("");
                      }
                    }}
                    placeholder={tr("admin.users.selectionnerSite")}
                    searchPlaceholder={tr("admin.users.rechercherSite")}
                    clearable
                  />
                </div>

                <div>
                  <SearchableSelect
                    id="edit_departement"
                    label={tr("admin.users.departementRattachement")}
                    options={(deptsQ.data ?? [])
                      .filter((d) => !site || !d.site || d.site === site)
                      .map((d) => ({
                        value: d.id_departement,
                        label: d.nom,
                        sublabel: d.site_nom ? tr("admin.users.site", { site_nom: d.site_nom }) : undefined,
                      }))}
                    value={departement}
                    onChange={(val) => {
                      setDepartement(val);
                      if (val && !site) {
                        const d = (deptsQ.data ?? []).find((x) => x.id_departement === val);
                        if (d && d.site) setSite(d.site);
                      }
                    }}
                    placeholder={tr("admin.users.selectionnerDepartement")}
                    searchPlaceholder={tr("admin.users.rechercherDepartement")}
                    clearable
                  />
                </div>
              </div>

              <div>
                <SearchableSelect
                  id="edit_superieur"
                  label={tr("admin.users.superieurHierarchique")}
                  options={(directoryQ.data ?? [])
                    .filter((other) => other.id_utilisateur !== id)
                    .map((other) => ({
                      value: other.id_utilisateur,
                      label: `${other.prenom} ${other.nom}`.trim(),
                      sublabel: [other.fonction, other.email].filter(Boolean).join(" · "),
                    }))}
                  value={superieur}
                  onChange={(val) => setSuperieur(val)}
                  placeholder={tr("admin.users.aucunSuperieurHierarchique")}
                  searchPlaceholder={tr("admin.users.rechercherCollaborateurNomEmail")}
                  clearable
                />
              </div>

              <div className="flex justify-between gap-2 pt-2 border-t border-line">
                <button type="button" className="btn-ghost !w-auto" onClick={() => setStep(2)}>{tr("admin.users.retourInfosPersonnelles")}</button>
                <div className="flex gap-2">
                  <button type="button" className="btn-ghost !w-auto" onClick={onCancel}>{tr("admin.users.annuler")}</button>
                  <button type="button" className="btn !w-auto" onClick={() => setStep(4)}>{tr("admin.users.continuerVersProfil")}</button>
                </div>
              </div>
            </form>
          ) : (
            <form key="edit-user-form-4" onSubmit={handleFinalSubmit} noValidate className="flex flex-col gap-3.5">
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="edit_formation_diplomes" className={labelCls}>{tr("admin.users.formationDiplomes")}</label>
                  <textarea id="edit_formation_diplomes" value={formationDiplomes} onChange={(e) => setFormationDiplomes(e.target.value)} rows={2} className="field resize-none" />
                </div>
                <div>
                  <label htmlFor="edit_langues_parlees" className={labelCls}>{tr("admin.users.languesParlees")}</label>
                  <input id="edit_langues_parlees" value={languesParlees} onChange={(e) => setLanguesParlees(e.target.value)} className="field" placeholder={tr("admin.users.exLanguesParlees")} />
                </div>
              </div>

              <div>
                <label htmlFor="edit_competences" className={labelCls}>{tr("admin.users.competences")}</label>
                <textarea
                  id="edit_competences"
                  value={competences}
                  onChange={(e) => setCompetences(e.target.value)}
                  rows={2}
                  className="field resize-none"
                  placeholder={tr("admin.users.competencesCles")}
                />
              </div>

              <div>
                <label htmlFor="edit_bio" className={labelCls}>{tr("admin.users.presentationBiographie")}</label>
                <textarea
                  id="edit_bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={2}
                  className="field resize-none"
                  placeholder={tr("admin.users.presentation")}
                />
              </div>

              <div>
                <label className={labelCls}>{tr("admin.users.photoProfil")}</label>
                <div className="flex items-center gap-3">
                  {photoPreview ? (
                    <div className="size-14 shrink-0 rounded-full overflow-hidden border border-line">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photoPreview} alt={tr("admin.users.photoProfil2")} className="size-full object-cover" />
                    </div>
                  ) : (
                    <div className="size-14 shrink-0 rounded-full bg-sand border border-line flex items-center justify-center text-soft">
                      <Upload size={18} />
                    </div>
                  )}
                  <div className="flex-1">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoChange}
                      className="text-xs text-soft file:mr-2 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-sand file:text-ink hover:file:bg-line cursor-pointer"
                    />
                    <p className="text-[11px] text-soft mt-1">{tr("admin.users.selectionnezNouvelleImageRemplacer")}</p>
                  </div>
                </div>
              </div>

              <div className="flex justify-between gap-2 pt-2 border-t border-line">
                <button type="button" className="btn-ghost !w-auto" onClick={() => setStep(3)}>{tr("admin.users.retourPoste")}</button>
                <div className="flex gap-2">
                  <button type="button" className="btn-ghost !w-auto" onClick={onCancel}>{tr("admin.users.annuler")}</button>
                  <button type="submit" className="btn !w-auto" disabled={pending}>
                    {pending && <Loader2 size={16} className="animate-spin" />}{tr("admin.users.enregistrerModifications")}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      )}
    </QueryBoundary>
  );
}

function RolesPanel({
  user,
  pending,
  error,
  onSubmit,
  onCancel,
}: {
  user: UserListItem;
  pending: boolean;
  error: string;
  onSubmit: (roles: string[]) => void;
  onCancel: () => void;
}) {
  const [roles, setRoles] = useState(user.roles.map((r) => r.id_role));
  return (
    <form noValidate className="flex flex-col gap-3.5" onSubmit={(e) => { e.preventDefault(); onSubmit(roles); }}>
      <Err msg={error} />
      <RolePicker value={roles} onChange={setRoles} />
      <div className="flex justify-end gap-2 pt-1 border-t border-line">
        <button type="button" className="btn-ghost !w-auto" onClick={onCancel}>{tr("admin.users.annuler")}</button>
        <button type="submit" className="btn" disabled={pending}>
          {pending && <Loader2 size={16} className="animate-spin" />}{tr("admin.users.enregistrerRoles")}
        </button>
      </div>
    </form>
  );
}

function SecretView({
  person,
  password,
  roleError,
  onDone,
}: {
  person: Person;
  password: string;
  roleError?: string;
  onDone: () => void;
}) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(tr("admin.users.identifiantMotPasse", { email: person.email, password }));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Pas d'accès presse-papier
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm leading-relaxed text-ink">
        {tr("admin.users.compte2")} <b>{person.prenom} {person.nom}</b> {tr("admin.users.eteCreeAvecMot")}
      </p>

      {roleError && (
        <div role="alert" className="border border-accent bg-accent/10 p-3 text-sm rounded-lg">
          {tr("admin.users.compteEstCreeMais")} {roleError}
        </div>
      )}

      <div className="rounded-lg border border-accent/50 bg-cream p-4 space-y-3">
        <div>
          <span className="block text-[13px] text-soft">{tr("admin.users.identifiantConnexion")}</span>
          <span className="font-semibold text-ink">{person.email}</span>
        </div>
        <div>
          <span className="block text-[13px] text-soft">{tr("admin.users.motPasseAttribue")}</span>
          <span className="select-all font-mono text-lg font-semibold tracking-wider text-ink">{password}</span>
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className="btn-ghost !w-auto" onClick={copy}>
          {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? tr("admin.users.copieDansPressePapier") : tr("admin.users.copierAcces")}
        </button>
        <button type="button" className="btn" onClick={onDone}>{tr("admin.users.termine")}</button>
      </div>
    </div>
  );
}


// ============================================================
// MODAL D'AFFECTATION SITE & DÉPARTEMENT DIRECT
// ============================================================
function AssignOrganizationModal({
  user,
  onCancel,
  onSuccess,
}: {
  user: UserListItem;
  onCancel: () => void;
  onSuccess: () => void;
}) {
  const detailQ = useUserDetail(user.id_utilisateur);
  const sitesQ = useSites();
  const deptsQ = useDepartements();
  const assignOrg = useAssignOrganization();

  const [siteId, setSiteId] = useState<string>("");
  const [deptId, setDeptId] = useState<string>("");
  const [initialized, setInitialized] = useState(false);
  const [error, setError] = useState("");

  if (detailQ.data && !initialized) {
    setSiteId(detailQ.data.site_id || detailQ.data.sites_ids?.[0] || "");
    setDeptId(detailQ.data.departement_id || detailQ.data.departements_ids?.[0] || "");
    setInitialized(true);
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await assignOrg.mutateAsync({
        id: user.id_utilisateur,
        site_id: siteId || null,
        departement_id: deptId || null,
      });
      onSuccess();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const filteredDepts = (deptsQ.data ?? []).filter((d) => !siteId || !d.site || d.site === siteId);

  return (
    <form onSubmit={handleSave} className="space-y-4">
      {error && <div className="border border-red-300 bg-red-50 p-3 text-xs text-red-700 rounded-lg">{error}</div>}

      <div className="rounded-xl border border-line bg-paper/60 p-3.5 space-y-1">
        <div className="font-semibold text-sm text-ink">{user.prenom} {user.nom}</div>
        <div className="text-xs text-soft">{user.email} {user.fonction ? `· ${user.fonction}` : ""}</div>
      </div>

      <div className="space-y-3">
        <SearchableSelect
          id="assign_site"
          label={tr("admin.users.siteAffectationPrincipal")}
          options={(sitesQ.data ?? []).map((s) => ({
            value: s.id_site,
            label: s.nom,
            sublabel: [s.type_site, s.role].filter(Boolean).join(" · "),
          }))}
          value={siteId}
          onChange={(val) => {
            setSiteId(val);
            if (val && deptId) {
              const d = (deptsQ.data ?? []).find((x) => x.id_departement === deptId);
              if (d && d.site && d.site !== val) {
                setDeptId("");
              }
            }
          }}
          placeholder={tr("admin.users.aucunSiteAffectation")}
          searchPlaceholder={tr("admin.users.rechercherSiteYaoundeDouala")}
          clearable
        />

        <SearchableSelect
          id="assign_dept"
          label={tr("admin.users.departementRattachement")}
          options={filteredDepts.map((d) => ({
            value: d.id_departement,
            label: d.nom,
            sublabel: d.site_nom ? tr("admin.users.site", { site_nom: d.site_nom }) : undefined,
          }))}
          value={deptId}
          onChange={(val) => {
            setDeptId(val);
            if (val && !siteId) {
              const d = (deptsQ.data ?? []).find((x) => x.id_departement === val);
              if (d && d.site) {
                setSiteId(d.site);
              }
            }
          }}
          placeholder={tr("admin.users.aucunDepartement")}
          searchPlaceholder={tr("admin.users.rechercherDepartementStudioRh")}
          clearable
        />
      </div>

      <div className="flex justify-end gap-2 pt-2 border-t border-line">
        <button type="button" className="btn-ghost !w-auto" onClick={onCancel}>
          {tr("admin.users.annuler")}
        </button>
        <button type="submit" className="btn !w-auto" disabled={assignOrg.isPending}>
          {assignOrg.isPending && <Loader2 size={16} className="animate-spin" />}
          {tr("admin.users.enregistrerAffectation")}
        </button>
      </div>
    </form>
  );
}
