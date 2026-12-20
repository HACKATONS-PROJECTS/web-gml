"use client";
import { tr } from "@/lib/i18n-core";

import { useState, useRef } from "react";

import {

  Briefcase, Building2, Calendar, Check, CheckCircle2,

  Download, Edit3, Eye, EyeOff, KeyRound, Loader2, LogOut, Mail,

  MapPin, Phone, Shield, Sparkles, Upload, User, Users, X

} from "lucide-react";

import QueryBoundary from "./QueryBoundary";

import Modal from "./admin/Modal";

import { getErrorMessage } from "@/lib/api/client";

import type { UserDetail, UserStatut } from "@/lib/api/types";

import { STATUT, deptColor, personInitials } from "@/lib/directory";

import { fmtDate } from "@/lib/format";

import { fmtDateTime } from "@/lib/publications";

import { useChangePassword, useLogout, useMe, useUpdateProfile } from "@/lib/queries";

import { useRouter } from "next/navigation";



const STATUT_BADGE: Record<UserStatut, { label: string; cls: string }> = {

  actif: { get label() { return tr("profile.panel.status.actif"); }, cls: "bg-emerald-50 text-emerald-800 ring-emerald-200" },

  inactif: { get label() { return tr("profile.panel.status.inactif"); }, cls: "bg-stone-100 text-stone-700 ring-stone-200" },

  suspendu: { get label() { return tr("labels.userStatus.suspendu"); }, cls: "bg-red-50 text-red-700 ring-red-200" },

  conge: { get label() { return tr("labels.userStatus.conge"); }, cls: "bg-amber-50 text-accent-dark ring-amber-200" },

};



const labelCls = "mb-1 block text-[13px] font-semibold text-ink";



export default function ProfilePanel() {

  const meQ = useMe();

  const updateProfile = useUpdateProfile();

  const changePassword = useChangePassword();

  const logout = useLogout();

  const router = useRouter();

  // Même déconnexion que la barre latérale (absente sur mobile) : cookies effacés, cache vidé, retour à la connexion
  const signOut = () => logout.mutate(undefined, { onSettled: () => router.push("/login") });



  const [editOpen, setEditOpen] = useState(false);

  const [pwdError, setPwdError] = useState("");

  const [showOldPwd, setShowOldPwd] = useState(false);

  const [showNewPwd, setShowNewPwd] = useState(false);



  function onPasswordSubmit(e: React.FormEvent<HTMLFormElement>) {

    e.preventDefault();

    const form = e.currentTarget;

    const f = new FormData(form);

    const old_password = String(f.get("old_password") ?? "");

    const new_password = String(f.get("new_password") ?? "");

    const confirm_password = String(f.get("confirm_password") ?? "");



    if (!old_password || !new_password) {

      return setPwdError(tr("profile.panel.errPwdMissing"));

    }

    if (new_password.length < 8) {

      return setPwdError(tr("profile.panel.errPwdLength"));

    }

    if (new_password !== confirm_password) {

      return setPwdError(tr("profile.panel.errPwdConfirm"));

    }



    setPwdError("");

    changePassword.mutate(

      { old_password, new_password, confirm_password },

      { onSuccess: () => form.reset() }

    );

  }



  return (

    <QueryBoundary query={meQ}>

      {(u) => {

        const skills = (u.competences ?? "").split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);

        const dept = u.departements?.[0];

        const statusBadge = STATUT_BADGE[u.statut] ?? STATUT_BADGE.actif;



        return (

          <div className="space-y-6">

            {/* ── 1. Hero Card : En-tête profil avec avatar & informations clés ── */}

            <div className="card relative overflow-hidden !p-6 sm:!p-8">

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">

                <div className="flex items-center gap-5">

                  {/* Photo de profil ou Initiales */}

                  <div className="relative size-20 sm:size-24 shrink-0 rounded-full font-display font-bold text-2xl sm:text-3xl flex items-center justify-center bg-sand text-ink ring-4 ring-paper shadow-sm overflow-hidden border border-line">

                    {u.photo_profil ? (

                      // eslint-disable-next-line @next/next/no-img-element

                      <img src={u.photo_profil} alt="" className="size-full object-cover" />

                    ) : (

                      personInitials(u)

                    )}

                  </div>



                  <div className="min-w-0">

                    <div className="flex flex-wrap items-center gap-2">

                      <h1 className="text-2xl sm:text-3xl font-bold font-display tracking-tight text-ink">

                        {u.prenom} {u.nom}

                      </h1>

                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${statusBadge.cls}`}>

                        {statusBadge.label}

                      </span>

                    </div>



                    <p className="mt-1 text-base sm:text-lg text-soft font-medium">

                      {u.fonction || tr("missions.team.collaborator")}

                    </p>



                    <div className="mt-2.5 flex flex-wrap items-center gap-2">

                      {dept && (

                        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-semibold ring-1 ${deptColor(dept).chip}`}>

                          <Building2 size={13} /> {dept}

                        </span>

                      )}

                      {u.sites?.map((s) => (

                        <span key={s} className="inline-flex items-center gap-1 rounded-full bg-paper px-2.5 py-0.5 text-xs font-medium text-soft ring-1 ring-line">

                          <MapPin size={12} /> {s}

                        </span>

                      ))}

                      {u.roles.map((r) => (

                        <span key={r.id_role} className="rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-semibold text-accent-dark">

                          {r.designation}

                        </span>

                      ))}

                    </div>

                  </div>

                </div>



                <div className="flex shrink-0 flex-col gap-2 self-stretch sm:flex-row sm:self-auto">

                  <button data-dokotia="modifier-profil"

                    type="button"

                    onClick={() => setEditOpen(true)}

                    className="btn !w-auto justify-center"

                  >

                    <Edit3 size={16} /> {tr("profile.panel.editProfile")}

                  </button>

                  <button data-dokotia="deconnexion"

                    type="button"

                    onClick={signOut}

                    disabled={logout.isPending}

                    className="btn-ghost !w-auto justify-center"

                  >

                    {logout.isPending ? <Loader2 size={16} className="animate-spin" /> : <LogOut size={16} />} {tr("sidebar.logout")}

                  </button>

                </div>

              </div>

            </div>



            {/* ── 2. Grille principale des détails ── */}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">

              {/* Colonne gauche (8 col) : Données personnelles, Compétences & Présentation */}

              <div className="space-y-6 lg:col-span-8">

                {/* Coordonnées & État civil */}

                <section className="card space-y-4">

                  <div className="kicker">{tr("profile.panel.contactSection")}</div>

                  <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">

                    <div className="rounded-xl border border-line bg-paper/50 p-3.5 space-y-1">

                      <dt className="text-xs text-soft font-medium flex items-center gap-1.5">

                        <Mail size={14} /> {tr("profile.panel.workEmail")}

                      </dt>

                      <dd className="font-semibold text-ink break-all">{u.email}</dd>

                    </div>



                    <div className="rounded-xl border border-line bg-paper/50 p-3.5 space-y-1">

                      <dt className="text-xs text-soft font-medium flex items-center gap-1.5">

                        <Phone size={14} /> {tr("profile.panel.workPhone")}

                      </dt>

                      <dd className="font-semibold text-ink">

                        {u.numero_de_telephone ? (

                          <a href={`tel:${u.numero_de_telephone.replace(/\s+/g, "")}`} className="hover:text-accent-dark hover:underline">

                            {u.numero_de_telephone}

                          </a>

                        ) : (

                          <span className="text-soft font-normal">{tr("profile.panel.notProvided")}</span>

                        )}

                      </dd>

                    </div>



                    <div className="rounded-xl border border-line bg-paper/50 p-3.5 space-y-1">

                      <dt className="text-xs text-soft font-medium flex items-center gap-1.5">

                        <User size={14} /> {tr("profile.panel.gender")}

                      </dt>

                      <dd className="font-semibold text-ink">

                        {u.sexe === "M" ? tr("profile.panel.maleLong") : u.sexe === "F" ? tr("profile.panel.femaleLong") : u.sexe === "A" ? tr("labels.eventTypes.autre") : <span className="text-soft font-normal">{tr("profile.panel.notSpecified")}</span>}

                      </dd>

                    </div>



                    <div className="rounded-xl border border-line bg-paper/50 p-3.5 space-y-1">

                      <dt className="text-xs text-soft font-medium flex items-center gap-1.5">

                        <Calendar size={14} /> {tr("profile.panel.birthDate")}

                      </dt>

                      <dd className="font-semibold text-ink">

                        {u.date_de_naissance ? fmtDate(u.date_de_naissance) : <span className="text-soft font-normal">{tr("profile.panel.notProvidedF")}</span>}

                      </dd>

                    </div>

                  </dl>

                </section>



                {/* Présentation / Biographie */}

                <section className="card space-y-3">

                  <div className="kicker">{tr("profile.panel.bioSection")}</div>

                  {u.bio ? (

                    <p className="whitespace-pre-line text-sm sm:text-base leading-relaxed text-ink/90">

                      {u.bio}

                    </p>

                  ) : (

                    <p className="text-sm text-soft italic">

                      {tr("profile.panel.noBio")}

                    </p>

                  )}

                </section>



                {/* Compétences & Savoir-faire */}

                <section className="card space-y-3">

                  <div className="kicker flex items-center gap-1.5">

                    <Sparkles size={14} /> {tr("profile.panel.skillsSection")}

                  </div>

                  {skills.length > 0 ? (

                    <div className="flex flex-wrap gap-2">

                      {skills.map((s) => (

                        <span

                          key={s}

                          className="rounded-full bg-paper px-3 py-1 text-sm font-medium text-ink ring-1 ring-line shadow-2xs"

                        >

                          {s}

                        </span>

                      ))}

                    </div>

                  ) : (

                    <p className="text-sm text-soft italic">

                      {tr("profile.panel.noSkills")}

                    </p>

                  )}

                </section>

              </div>



              {/* Colonne droite (4 col) : Organisation, Sécurité & Mot de passe */}

              <div className="space-y-6 lg:col-span-4">

                {/* Organisation & Hiérarchie */}

                <section className="card space-y-3.5">

                  <div className="kicker">{tr("profile.panel.orgSection")}</div>

                  <dl className="space-y-3 text-sm">

                    {u.superieur_nom && (

                      <div className="rounded-xl bg-paper p-3 border border-line">

                        <dt className="text-xs text-soft font-medium flex items-center gap-1.5 mb-1">

                          <Users size={14} /> {tr("profile.panel.manager")}

                        </dt>

                        <dd className="font-semibold text-ink">{u.superieur_nom}</dd>

                      </div>

                    )}



                    <div className="row !py-2">

                      <dt className="text-soft">{tr("profile.panel.joinDate")}</dt>

                      <dd className="font-semibold text-ink">{fmtDate(u.date_joined)}</dd>

                    </div>



                    <div className="row !py-2">

                      <dt className="text-soft">{tr("profile.panel.lastLogin")}</dt>

                      <dd className="font-semibold text-ink">{fmtDateTime(u.derniere_connexion)}</dd>

                    </div>



                    <div className="row !py-2">

                      <dt className="text-soft">{tr("profile.panel.permissions")}</dt>

                      <dd className="font-semibold text-ink">

                        {u.permission_codes?.length ?? 0} permission{(u.permission_codes?.length ?? 0) > 1 ? "s" : ""}

                      </dd>

                    </div>

                  </dl>

                </section>



                {/* Sécurité & Mot de passe */}

                <section className="card space-y-3">

                  <div className="kicker flex items-center gap-1.5">

                    <KeyRound size={14} /> {tr("profile.panel.security")}

                  </div>



                  <form onSubmit={onPasswordSubmit} noValidate className="flex flex-col gap-3">

                    <div>

                      <label htmlFor="old_password" className={labelCls}>{tr("labels.fields.old_password")}</label>

                      <div className="relative">

                        <input

                          id="old_password"

                          name="old_password"

                          type={showOldPwd ? "text" : "password"}

                          autoComplete="current-password"

                          className="field pr-10"

                          required

                        />

                        <button

                          type="button"

                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-soft hover:text-ink"

                          onClick={() => setShowOldPwd(!showOldPwd)}

                          tabIndex={-1}

                        >

                          {showOldPwd ? <EyeOff size={16} /> : <Eye size={16} />}

                        </button>

                      </div>

                    </div>



                    <div>

                      <label htmlFor="new_password" className={labelCls}>{tr("labels.fields.new_password")}</label>

                      <div className="relative">

                        <input

                          id="new_password"

                          name="new_password"

                          type={showNewPwd ? "text" : "password"}

                          autoComplete="new-password"

                          className="field pr-10"

                          required

                          placeholder={tr("profile.panel.minChars")}

                        />

                        <button

                          type="button"

                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-soft hover:text-ink"

                          onClick={() => setShowNewPwd(!showNewPwd)}

                          tabIndex={-1}

                        >

                          {showNewPwd ? <EyeOff size={16} /> : <Eye size={16} />}

                        </button>

                      </div>

                    </div>



                    <div>

                      <label htmlFor="confirm_password" className={labelCls}>{tr("profile.panel.confirmNewPwd")}</label>

                      <input

                        id="confirm_password"

                        name="confirm_password"

                        type="password"

                        autoComplete="new-password"

                        className="field"

                        required

                      />

                    </div>



                    {(pwdError || changePassword.isError) && (

                      <div role="alert" className="border border-red-300 bg-red-50 p-2.5 text-xs text-red-700 rounded-lg">

                        {pwdError || getErrorMessage(changePassword.error)}

                      </div>

                    )}



                    {changePassword.isSuccess && !pwdError && (

                      <div role="status" className="flex items-center gap-2 border border-ok/40 bg-ok/10 p-2.5 text-xs text-ok rounded-lg">

                        <CheckCircle2 size={15} aria-hidden /> {tr("profile.panel.pwdUpdated")}

                      </div>

                    )}



                    <button

                      type="submit"

                      className="btn mt-1"

                      disabled={changePassword.isPending}

                    >

                      {changePassword.isPending && <Loader2 size={16} className="animate-spin" />}

                      {tr("profile.panel.updatePwd")}

                    </button>

                  </form>

                </section>

              </div>

            </div>



            {/* ── 3. Modal d'édition de profil ── */}

            <Modal
              open={editOpen}
              onClose={() => setEditOpen(false)}
              title={tr("profile.panel.editTitle")}
              subtitle={tr("profile.panel.editSubtitle")}
              size="lg"
              icon={<User size={20} className="text-accent" />}
            >

              <ProfileEditForm

                user={u}

                pending={updateProfile.isPending}

                onCancel={() => setEditOpen(false)}

                onSubmit={async (formData) => {

                  await updateProfile.mutateAsync(formData);

                  setEditOpen(false);

                }}

              />

            </Modal>

          </div>

        );

      }}

    </QueryBoundary>

  );

}



// ============================================================

// FORMULAIRE D'ÉDITION DU PROFIL PERSONNEL (MULTI-ÉTAPES)

// ============================================================

function ProfileEditForm({

  user,

  pending,

  onSubmit,

  onCancel,

}: {

  user: UserDetail;

  pending: boolean;

  onSubmit: (formData: FormData) => Promise<void>;

  onCancel: () => void;

}) {

  const [step, setStep] = useState<1 | 2>(1);

  const [error, setError] = useState("");



  const [prenom, setPrenom] = useState(user.prenom || "");

  const [nom, setNom] = useState(user.nom || "");

  const [email, setEmail] = useState(user.email || "");

  const [fonction, setFonction] = useState(user.fonction || "");

  const [telephone, setTelephone] = useState(user.numero_de_telephone || "");

  const [sexe, setSexe] = useState<"" | "M" | "F" | "A">(user.sexe || "");

  const [dateNaissance, setDateNaissance] = useState(user.date_de_naissance || "");

  const [competences, setCompetences] = useState(user.competences || "");

  const [bio, setBio] = useState(user.bio || "");



  const [photoFile, setPhotoFile] = useState<File | null>(null);

  const [photoPreview, setPhotoPreview] = useState<string | null>(user.photo_profil);

  const fileInputRef = useRef<HTMLInputElement>(null);



  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {

    const file = e.target.files?.[0];

    if (file) {

      if (file.size > 5 * 1024 * 1024) {

        setError(tr("profile.panel.errPhotoSize"));

        return;

      }

      setPhotoFile(file);

      setPhotoPreview(URL.createObjectURL(file));

      setError("");

    }

  }



  function validateStep1() {

    if (!prenom.trim() || !nom.trim()) {

      setError(tr("profile.panel.errName"));

      return false;

    }

    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {

      setError(tr("profile.panel.errEmail"));

      return false;

    }

    setError("");

    return true;

  }



  function handleNext(e: React.FormEvent) {

    e.preventDefault();

    if (validateStep1()) {

      setStep(2);

    }

  }



  async function handleFinalSubmit(e: React.FormEvent) {

    e.preventDefault();

    setError("");



    try {

      const fd = new FormData();

      fd.append("prenom", prenom.trim());

      fd.append("nom", nom.trim());

      fd.append("email", email.trim().toLowerCase());

      fd.append("fonction", fonction.trim());

      fd.append("numero_de_telephone", telephone.trim());

      if (sexe) fd.append("sexe", sexe);

      if (dateNaissance) fd.append("date_de_naissance", dateNaissance);

      if (competences.trim()) fd.append("competences", competences.trim());

      if (bio.trim()) fd.append("bio", bio.trim());

      if (photoFile) fd.append("photo_profil", photoFile);



      await onSubmit(fd);

    } catch (err) {

      setError(getErrorMessage(err));

    }

  }



  return (

    <div className="space-y-4">

      {/* Wizard Step Indicator */}

      <div className="w-full pb-2">

        <div className="flex items-center justify-between text-xs font-medium text-soft mb-2">

          <span className={step === 1 ? "font-semibold text-ink" : "text-emerald-700 font-medium"}>

            {tr("profile.panel.step1")}

          </span>

          <span className={step === 2 ? "font-semibold text-ink" : "text-soft"}>

            {tr("profile.panel.step2")}

          </span>

        </div>

        <div className="h-1.5 w-full bg-line rounded-full overflow-hidden">

          <div

            className="h-full bg-accent transition-all duration-300"

            style={{ width: step === 1 ? "50%" : "100%" }}

          />

        </div>

      </div>



      {error && (

        <div role="alert" className="border border-red-300 bg-red-50 p-3 text-sm text-red-700 rounded-lg">

          {error}

        </div>

      )}



      {step === 1 ? (

        <form key="profile-edit-form-1" onSubmit={handleNext} noValidate className="flex flex-col gap-3.5">

          <div className="grid gap-3.5 sm:grid-cols-2">

            <div>

              <label htmlFor="edit_prenom" className={labelCls}>{tr("labels.fields.prenom")} *</label>

              <input

                id="edit_prenom"

                value={prenom}

                onChange={(e) => setPrenom(e.target.value)}

                className="field"

                required

              />

            </div>

            <div>

              <label htmlFor="edit_nom" className={labelCls}>{tr("labels.fields.nom")} *</label>

              <input

                id="edit_nom"

                value={nom}

                onChange={(e) => setNom(e.target.value)}

                className="field"

                required

              />

            </div>

          </div>



          <div>

            <label htmlFor="edit_email" className={labelCls}>{tr("profile.panel.workEmail")} *</label>

            <input

              id="edit_email"

              type="email"

              value={email}

              onChange={(e) => setEmail(e.target.value)}

              className="field"

              required

            />

          </div>



          <div className="grid gap-3.5 sm:grid-cols-2">

            <div>

              <label htmlFor="edit_fonction" className={labelCls}>{tr("profile.panel.jobTitle")}</label>

              <input

                id="edit_fonction"

                value={fonction}

                onChange={(e) => setFonction(e.target.value)}

                className="field"

              />

            </div>

            <div>

              <label htmlFor="edit_tel" className={labelCls}>{tr("profile.panel.phoneNumber")}</label>

              <input

                id="edit_tel"

                type="tel"

                value={telephone}

                onChange={(e) => setTelephone(e.target.value)}

                className="field"

                placeholder="+33 6 12 34 56 78"

              />

            </div>

          </div>



          <div className="grid gap-3.5 sm:grid-cols-2">

            <div>

              <label htmlFor="edit_sexe" className={labelCls}>{tr("profile.panel.gender")}</label>

              <select

                id="edit_sexe"

                value={sexe}

                onChange={(e) => setSexe(e.target.value as "" | "M" | "F" | "A")}

                className="field"

              >

                <option value="">{tr("profile.panel.notSpecified")}</option>

                <option value="M">{tr("directory.male")}</option>

                <option value="F">{tr("directory.female")}</option>

                <option value="A">{tr("labels.eventTypes.autre")}</option>

              </select>

            </div>

            <div>

              <label htmlFor="edit_naissance" className={labelCls}>{tr("profile.panel.birthDate")}</label>

              <input

                id="edit_naissance"

                type="date"

                value={dateNaissance}

                onChange={(e) => setDateNaissance(e.target.value)}

                className="field"

              />

            </div>

          </div>



          <div className="flex justify-end gap-2 pt-2 border-t border-line">

            <button type="button" className="btn-ghost !w-auto" onClick={onCancel}>{tr("common.cancel")}</button>

            <button key="profile-btn-step-1" type="button" onClick={handleNext} className="btn !w-auto">{tr("profile.panel.nextStep")}</button>

          </div>

        </form>

      ) : (

        <form key="profile-edit-form-2" onSubmit={handleFinalSubmit} noValidate className="flex flex-col gap-4">

          {/* Photo de profil */}

          <div>

            <label className={labelCls}>{tr("profile.panel.photo")}</label>

            <div className="flex items-center gap-4">

              <div className="relative size-16 shrink-0 rounded-full overflow-hidden border border-line bg-sand flex items-center justify-center text-ink font-bold text-xl">

                {photoPreview ? (

                  // eslint-disable-next-line @next/next/no-img-element

                  <img src={photoPreview} alt={tr("profile.panel.preview")} className="size-full object-cover" />

                ) : user.photo_profil ? (

                  // eslint-disable-next-line @next/next/no-img-element

                  <img src={user.photo_profil} alt={tr("profile.panel.currentPhoto")} className="size-full object-cover" />

                ) : (

                  personInitials(user)

                )}

              </div>



              <div className="flex-1">

                <input

                  ref={fileInputRef}

                  type="file"

                  accept="image/jpeg,image/png,image/webp"

                  onChange={handlePhotoChange}

                  className="text-xs text-soft file:mr-2 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-sand file:text-ink hover:file:bg-line cursor-pointer"

                />

                <p className="text-[11px] text-soft mt-1">

                  {tr("profile.panel.formats")}

                </p>

              </div>

            </div>

          </div>



          <div>

            <label htmlFor="edit_competences" className={labelCls}>{tr("profile.panel.keySkills")}</label>

            <textarea

              id="edit_competences"

              value={competences}

              onChange={(e) => setCompetences(e.target.value)}

              rows={2}

              className="field resize-none"

              placeholder={tr("profile.panel.skillsPlaceholder")}

            />

          </div>



          <div>

            <label htmlFor="edit_bio" className={labelCls}>{tr("profile.panel.bio")}</label>

            <textarea

              id="edit_bio"

              value={bio}

              onChange={(e) => setBio(e.target.value)}

              rows={3}

              className="field resize-none"

              placeholder={tr("profile.panel.bioPlaceholder")}

            />

          </div>



          <div className="flex justify-between gap-2 pt-2 border-t border-line">

            <button type="button" className="btn-ghost !w-auto" onClick={() => setStep(1)}>

              {tr("profile.panel.backToIdentity")}

            </button>

            <div className="flex gap-2">

              <button type="button" className="btn-ghost !w-auto" onClick={onCancel}>{tr("common.cancel")}</button>

              <button key="profile-btn-submit-final" type="submit" className="btn !w-auto" disabled={pending}>

                {pending && <Loader2 size={16} className="animate-spin" />} {tr("news.publishForm.saveChanges")}

              </button>

            </div>

          </div>

        </form>

      )}

    </div>

  );

}

