"use client";
import { Suspense, useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Mise en évidence demandée par dokotIA : un lien « /page?dokotia=<cible> » fait défiler la page
 * jusqu'à l'élément [data-dokotia="<cible>"] et l'encadre quelques secondes.
 * L'élément peut apparaître tard (données en cours de chargement, mission à sélectionner) :
 * on l'attend un moment avant d'abandonner sans bruit.
 */
const PARAM = "dokotia";
const WAIT_MS = 15_000;
const HIGHLIGHT_MS = 5_000;
const FADE_MS = 300;
const PADDING = 6;

/**
 * Grise le reste de la page autour de l'élément : un calque fixe posé sur l'élément porte une ombre
 * immense qui couvre l'écran. Il suit l'élément (défilement, mise en page) et ne capte aucun clic ;
 * le premier clic, une touche ou la fin du délai le retirent. Renvoie la fonction d'arrêt.
 */
function spotlight(el: HTMLElement) {
  el.classList.add("dokotia-highlight");
  const veil = document.createElement("div");
  veil.setAttribute("aria-hidden", "true");
  const radius = parseFloat(getComputedStyle(el).borderRadius) || 0;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  Object.assign(veil.style, {
    position: "fixed",
    top: "0",
    left: "0",
    zIndex: "85",
    pointerEvents: "none",
    borderRadius: `${radius + PADDING}px`,
    boxShadow: "0 0 0 200vmax rgba(1,22,39, 0.55)",
    opacity: "0",
    transition: reduceMotion ? "none" : `opacity ${FADE_MS}ms ease-out`,
  });
  document.body.appendChild(veil);

  let frame = 0;
  const place = () => {
    const r = el.getBoundingClientRect();
    veil.style.transform = `translate(${r.left - PADDING}px, ${r.top - PADDING}px)`;
    veil.style.width = `${r.width + PADDING * 2}px`;
    veil.style.height = `${r.height + PADDING * 2}px`;
    frame = requestAnimationFrame(place);
  };
  place();
  requestAnimationFrame(() => (veil.style.opacity = "1"));

  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    window.clearTimeout(timer);
    document.removeEventListener("pointerdown", stop, true);
    document.removeEventListener("keydown", stop, true);
    el.classList.remove("dokotia-highlight");
    veil.style.opacity = "0";
    window.setTimeout(() => {
      cancelAnimationFrame(frame);
      veil.remove();
    }, FADE_MS);
  };
  const timer = window.setTimeout(stop, HIGHLIGHT_MS);
  document.addEventListener("pointerdown", stop, true);
  document.addEventListener("keydown", stop, true);
  return stop;
}

function Highlighter() {
  const pathname = usePathname();
  const target = useSearchParams().get(PARAM);

  useEffect(() => {
    if (!target || !/^[a-z0-9-]+$/.test(target)) return;

    // Le paramètre a servi : on le retire de l'adresse pour qu'un rechargement ne rejoue pas l'effet
    const url = new URL(window.location.href);
    url.searchParams.delete(PARAM);
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);

    let stopSpotlight: (() => void) | undefined;
    const highlight = (el: HTMLElement) => {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      stopSpotlight = spotlight(el);
    };

    const find = () => document.querySelector<HTMLElement>(`[data-dokotia="${target}"]`);
    const found = find();
    if (found) {
      highlight(found);
      return () => stopSpotlight?.();
    }

    const observer = new MutationObserver(() => {
      const el = find();
      if (!el) return;
      observer.disconnect();
      highlight(el);
    });
    observer.observe(document.body, { childList: true, subtree: true });
    const giveUp = window.setTimeout(() => observer.disconnect(), WAIT_MS);
    return () => {
      observer.disconnect();
      window.clearTimeout(giveUp);
      stopSpotlight?.();
    };
  }, [pathname, target]);

  return null;
}

export default function DokotiaHighlight() {
  return (
    <Suspense fallback={null}>
      <Highlighter />
    </Suspense>
  );
}
