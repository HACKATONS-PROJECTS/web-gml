"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import DecoArches from "@/components/DecoArches";
import Logo from "@/components/Logo";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { getErrorMessage } from "@/lib/api/client";
import { PHOTOS } from "@/lib/images";
import { useLogin } from "@/lib/queries";
import { useTranslation } from "@/lib/i18n";

const EASE = [0.16, 1, 0.3, 1] as const;

export default function Login() {
  const router = useRouter();
  const login = useLogin();
  const { t } = useTranslation();
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = [
    {
      kicker: t("login.slides.vision.kicker", "Vision d'entreprise"),
      titleHighlight: t("login.slides.vision.titleHighlight", "Mieux communiquer"),
      titleRest: t("login.slides.vision.titleRest", "pour mieux performer."),
      description: t("login.slides.vision.description", "L’intranet de GML rassemble les actualités, documents, missions et idées de toute l’équipe au même endroit."),
      badge: t("login.slides.vision.badge", "Une seule plateforme pour toute l’équipe"),
      photo: PHOTOS.studio,
    },
    {
      kicker: t("login.slides.synergy.kicker", "Synergie des pôles"),
      titleHighlight: t("login.slides.synergy.titleHighlight", "Collaboration de départements"),
      titleRest: t("login.slides.synergy.titleRest", "l'excellence collective."),
      description: t("login.slides.synergy.description", "La convergence de nos expertises en cartographie, photogrammétrie et inspection par drone au sein d’une plateforme unifiée."),
      badge: t("login.slides.synergy.badge", "Des pôles d’activité en synergie"),
      photo: PHOTOS.team,
    },
    {
      kicker: t("login.slides.coordination.kicker", "Coordination terrain"),
      titleHighlight: t("login.slides.coordination.titleHighlight", "Opérations en direct"),
      titleRest: t("login.slides.coordination.titleRest", "et suivi en temps réel."),
      description: t("login.slides.coordination.description", "Planning des interventions, feuilles de route et fiches techniques synchronisées pour nos équipes déployées."),
      badge: t("login.slides.coordination.badge", "Suivi des missions actives"),
      photo: PHOTOS.photographer,
    },
    {
      kicker: t("login.slides.dialogue.kicker", "Dialogue ascendant"),
      titleHighlight: t("login.slides.dialogue.titleHighlight", "Vos suggestions comptent,"),
      titleRest: t("login.slides.dialogue.titleRest", "construisons demain."),
      description: t("login.slides.dialogue.description", "Une boîte à idées numérique et un espace d'échange ouvert pour valoriser chaque initiative et simplifier le quotidien."),
      badge: t("login.slides.dialogue.badge", "Communication transparente"),
      photo: null,
      banner: PHOTOS.brand,
    },
  ];

  // Rotation automatique toutes les 5.5 secondes
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [slides.length]);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (!f.get("email") || !f.get("password")) {
      return setError(t("login.missingFields", "Renseignez votre identifiant et votre mot de passe."));
    }
    setError("");
    login.mutate(
      { email: String(f.get("email")).trim(), password: String(f.get("password")) },
      { onSuccess: () => router.push("/"), onError: (err) => setError(getErrorMessage(err)) }
    );
  }

  const slide = slides[currentSlide];

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.15fr_1fr]">
      {/* ── Bloc Gauche : Visuel & Textes dynamiques (Masqué sur mobile, visible uniquement sur desktop lg+) ── */}
      <section className="relative hidden lg:flex min-h-screen overflow-hidden bg-[#011627]">
        {/* Photos : une par diapositive, en fondu enchaîné, plein cadre */}
        <div className="absolute inset-0">
          {slides.map((s, idx) =>
            s.photo ? (
              <Image
                key={s.photo.src}
                src={s.photo.src}
                alt={idx === currentSlide ? s.photo.alt : ""}
                aria-hidden={idx !== currentSlide}
                fill
                preload={idx === 0}
                sizes="(min-width: 1024px) 54vw, 1px"
                className={`object-cover transition-opacity duration-1000 ease-out ${idx === currentSlide ? "opacity-100" : "opacity-0"}`}
              />
            ) : null
          )}
          <div
            aria-hidden
            className="absolute inset-0 bg-gradient-to-tr from-ink/85 via-ink/45 to-ink/35"
          />
          <div
            aria-hidden
            className="absolute -left-20 -top-20 size-[32rem] rounded-full bg-accent/20 blur-[100px]"
          />
          <div
            aria-hidden
            className="absolute -right-20 -bottom-20 size-[28rem] rounded-full bg-accent-light/20 blur-[90px]"
          />
        </div>

        <div className="relative z-10 flex w-full flex-col justify-between p-10 lg:p-14 text-white">
          {/* Logo en haut */}
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            <Logo className="w-fit" />
          </motion.div>

          {/* Bloc de texte animé qui change dynamiquement */}
          <div className="my-auto py-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentSlide}
                initial={{ opacity: 0, y: 22, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -18, filter: "blur(6px)" }}
                transition={{ duration: 0.55, ease: EASE }}
                className="max-w-xl space-y-4"
              >
                {/* Kicker badge avec animation */}
                {/* <div className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/15 px-3 py-1 text-xs font-semibold text-accent backdrop-blur-md">
                  <Sparkles size={12} className="animate-pulse" />
                  <span className="uppercase tracking-widest text-xs font-bold">
                    {slide.kicker}
                  </span>
                </div> */}

                {/* Titre principal */}
                <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
                  <span className="text-accent-light font-extrabold">{slide.titleHighlight}</span>{" "}
                  {slide.titleRest}
                </h1>

                {/* Description */}
                <p className="text-sm sm:text-base leading-relaxed text-white/80">
                  {slide.description}
                </p>

                {slide.banner && (
                  <div className="relative aspect-[1128/191] w-full max-w-lg overflow-hidden rounded-xl bg-white shadow-lg">
                    <Image src={slide.banner.src} alt={slide.banner.alt} fill sizes="512px" className="object-contain" />
                  </div>
                )}

                {/* Badge d'information supplémentaire */}
                {/* <div className="pt-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/70 backdrop-blur-xs">
                    <ShieldCheck size={14} className="text-emerald-400" />
                    {slide.badge}
                  </span>
                </div> */}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Navigation & Indicateurs du carousel en bas */}
          <div className="flex items-center justify-between border-t border-white/10 pt-4">
            {/* Barres d'indication progressives */}
            <div className="flex items-center gap-2">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCurrentSlide(idx)}
                  aria-label={t("login.goToSlide", { number: idx + 1 }, `Aller au slide ${idx + 1}`)}
                  className="group py-2 focus:outline-none"
                >
                  <div
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      idx === currentSlide
                        ? "w-8 bg-accent shadow-xs"
                        : "w-2.5 bg-white/30 group-hover:bg-white/60"
                    }`}
                  />
                </button>
              ))}
            </div>

            {/* Boutons flèches manuel */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length)
                }
                aria-label={t("login.prevSlide", "Slide précédent")}
                className="flex size-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/70 transition-colors hover:border-accent hover:bg-accent hover:text-white"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() => setCurrentSlide((prev) => (prev + 1) % slides.length)}
                aria-label={t("login.nextSlide", "Slide suivant")}
                className="flex size-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/70 transition-colors hover:border-accent hover:bg-accent hover:text-white"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Bloc Formulaire : Centré avec Logo fond sombre sur mobile ── */}
      <section className="relative isolate flex min-h-screen w-full flex-col items-center justify-center overflow-hidden p-4 sm:p-8 lg:p-12">
        {/* Sélecteur de langue en haut à droite */}
        <div className="absolute right-4 top-4 z-20 sm:right-6 sm:top-6">
          <LanguageSwitcher />
        </div>

        <DecoArches tone="color" className="-bottom-4 -left-6 -z-10 w-[220px] opacity-40 sm:w-[320px]" />
        <DecoArches className="-right-6 -top-4 -z-10 w-[180px] rotate-180 opacity-[0.12] sm:w-[260px]" />
        {/* Logo avec fond sombre et marges dessus et dessous assez grandes (< lg) */}
        <div className="mt-8 mb-10 sm:mt-10 sm:mb-12 flex flex-col items-center gap-2.5 lg:hidden">
          <div className="flex items-center justify-center rounded-2xl border border-accent-light/30 bg-ink px-8 py-4.5 shadow-sm">
            <Logo className="w-fit" tone="dark" />
          </div>
          <span className="text-xs font-semibold uppercase tracking-widest text-accent-dark">
            {t("login.portalTitle", "Portail Intranet")}
          </span>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.1, ease: EASE }}
          className="w-full max-w-md"
        >
          <form onSubmit={onSubmit} noValidate className="card flex flex-col gap-4.5 p-6 sm:p-8 border border-accent/30">
            <div>
              <div className="kicker">{t("login.kicker", "Espace réservé au personnel")}</div>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink">{t("login.title", "Connexion")}</h2>
              <p className="mt-0.5 text-xs text-soft">
                {t("login.subtitle", "Accédez à votre espace intranet GML")}
              </p>
            </div>

            {error && (
              <motion.div
                key={error}
                role="alert"
                animate={{ x: [0, -8, 8, -5, 5, 0] }}
                transition={{ duration: 0.4 }}
                className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-xs sm:text-sm text-red-700"
              >
                <AlertCircle size={16} className="shrink-0 text-red-600" />
                <span>{error}</span>
              </motion.div>
            )}

            <div>
              <label htmlFor="email" className="mb-1 block text-xs font-semibold text-ink">
                {t("login.emailLabel", "Adresse e-mail professionnelle")}
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  aria-hidden
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-soft"
                />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  className="field pl-9"
                  placeholder={t("login.emailPlaceholder", "prenom.nom@gml.com")}
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="mb-1 block text-xs font-semibold text-ink">
                {t("login.passwordLabel", "Mot de passe")}
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  aria-hidden
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-soft"
                />
                <input
                  id="password"
                  name="password"
                  type={show ? "text" : "password"}
                  autoComplete="current-password"
                  className="field px-9"
                />
                <button
                  type="button"
                  onClick={() => setShow(!show)}
                  aria-label={show ? t("login.hidePassword", "Masquer le mot de passe") : t("login.showPassword", "Afficher le mot de passe")}
                  className="absolute right-0 top-0 grid size-10 place-items-center text-soft hover:text-ink transition-colors"
                >
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <label className="flex items-center gap-2 text-soft hover:text-ink cursor-pointer">
                <input type="checkbox" className="size-4 accent-[#2b66a6] rounded" />
                <span>{t("login.rememberMe", "Rester connecté")}</span>
              </label>
              <a
                href="#"
                className="font-medium text-accent-dark underline-offset-4 hover:underline"
              >
                {t("login.forgotPassword", "Mot de passe oublié ?")}
              </a>
            </div>

            <button
              type="submit"
              className="btn w-full mt-1"
              disabled={login.isPending}
            >
              {login.isPending ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <LogIn size={18} />
              )}
              <span>{login.isPending ? t("login.signingIn", "Connexion en cours...") : t("login.signInBtn", "Se connecter")}</span>
            </button>
          </form>

          <p className="mt-4 text-center text-xs text-soft">
            {t("login.supportHelp", "Un problème d’accès ? Contactez le service RH ou votre administrateur.")}
          </p>
        </motion.div>
      </section>
    </div>
  );
}
