"use client";
import { useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { CalendarDays, MapPinned, Newspaper } from "lucide-react";
import { IMAGES, PHOTOS } from "@/lib/images";
import { useEvents, useMe, useMissions, useNews } from "@/lib/queries";
import { useTranslation } from "@/lib/i18n";

const noop = () => () => {};
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Bandeau d'accueil compact : qui je suis, quel jour on est, et les trois chiffres qui comptent aujourd'hui. */
export default function HomeWelcome() {
  const { data: me } = useMe();
  const { data: news } = useNews();
  const { data: missions } = useMissions();
  const { data: events } = useEvents();
  const { locale, t } = useTranslation();

  // Date calculée uniquement dans le navigateur (ni pendant le pré-rendu, ni à l'hydratation)
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const dateLocale = locale === "en" ? "en-US" : "fr-FR";
  const today = hydrated ? capitalize(new Date().toLocaleDateString(dateLocale, { weekday: "long", day: "numeric", month: "long", year: "numeric" })) : "";

  const role = [me?.roles[0]?.designation ?? me?.fonction, me?.departements?.[0]].filter(Boolean).join(" · ");
  const toRead = news?.filter((n) => n.priority !== "info").length;
  const activeMissions = missions?.filter((m) => m.status !== "terminee").length;
  const next = events?.[0];

  const chips = [
    {
      href: "/actualites",
      icon: Newspaper,
      value: toRead,
      label: toRead === 1 ? t("home.importantNote", "note importante") : t("home.importantNotes", "notes importantes"),
    },
    {
      href: "/carte-missions",
      icon: MapPinned,
      value: activeMissions,
      label: activeMissions === 1 ? t("home.activeMission", "mission active") : t("home.activeMissions", "missions actives"),
    },
    {
      href: "/calendrier",
      icon: CalendarDays,
      value: events?.length,
      label: t("home.upcomingEvents", "rendez-vous à venir"),
    },
  ];

  return (
    <section
      aria-label="Bienvenue"
      className="relative isolate w-full overflow-hidden bg-ink pt-20 pb-10 sm:pt-24 sm:pb-12 lg:pt-24 lg:pb-14"
    >
      {/* Photo du studio en plein cadre, sous un voile léger qui garde le texte lisible */}
      <Image
        src={IMAGES.homeHero ?? PHOTOS.team.src}
        alt={PHOTOS.studio.alt}
        fill
        preload
        sizes="100vw"
        className="-z-10 object-cover object-[50%_45%]"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-gradient-to-b from-ink/50 via-ink/25 to-ink/60"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/80 via-ink/45 to-transparent sm:from-ink/75 sm:via-ink/35"
      />
      <Image
        src="/images/drone-2.png"
        alt=""
        aria-hidden
        width={512}
        height={512}
        className="absolute -right-6 top-12 -z-10 hidden h-auto w-[320px] opacity-20 lg:block xl:w-[400px]"
      />

      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-accent-light/40 bg-ink/60 px-3.5 py-1 text-xs font-medium text-sky-300 backdrop-blur-md shadow-xs">
            <CalendarDays size={13} className="text-accent-light shrink-0" />
            <span>{today || t("home.today", "Aujourd'hui")}</span>
          </div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
            {t("home.hello", "Bonjour")}{me?.prenom ? `, ${me.prenom}` : ""}
          </h1>
          {role && <p className="text-sm text-white/80 sm:text-base">{role}</p>}
          <p className="mt-1 text-xs leading-relaxed text-white/75 sm:text-sm">
            {t("home.portalSubtitle", "Bienvenue sur votre portail d'entreprise")}{" "}
            <span className="font-semibold text-sky-300">GML</span>.{" "}
            {t("home.portalDescription", "Consultez vos indicateurs du jour, notes de service et documents de référence.")}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-2.5">
          {chips.map(({ href, icon: Icon, value, label }) => (
            <Link
              key={href}
              href={href}
              // className="group flex items-center gap-3 rounded-2xl border border-white/15 bg-ink/50 px-3 py-2.5 backdrop-blur-md transition-all hover:-translate-y-[1px] hover:border-accent-light/50 hover:bg-ink/60 sm:px-4"
              className="group flex items-center gap-3 rounded-2xl border border-white/15 bg-ink/50 px-3 py-2.5 backdrop-blur-md transition-all hover:-translate-y-[1px] hover:border-accent-light/50 hover:bg-ink/60 sm:px-4"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[image:var(--accent-grad)] text-white shadow-xs">
                <Icon size={18} aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block font-display text-xl font-bold leading-none text-white">
                  {value ?? "–"}
                </span>
                <span className="mt-1 block truncate text-xs text-white/75">
                  {label}
                </span>
              </span>
            </Link>
          ))}
        </div>

        {next && (
          <div className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-white/15 bg-ink/40 px-3.5 py-3 text-xs text-white/80 backdrop-blur-md">
            <span className="font-medium text-sky-300">{t("home.nextEvent", "Prochain rendez-vous")}</span>
            <span className="text-white/40">·</span>
            <span className="font-semibold text-white">{next.title}</span>
            <span className="text-white/60">
              {t("home.on", "le")} {next.day} {next.month} {t("home.at", "à")} {next.time}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
