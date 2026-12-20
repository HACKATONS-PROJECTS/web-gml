"use client";

import { usePathname } from "next/navigation";
import DecoArches from "./DecoArches";

/** Pages qui ont leur propre décor (connexion) ou qui occupent tout l'écran (carte interactive). */
const HIDDEN_ON = ["/login", "/carte-missions"];

/**
 * Fond décoratif global : arches Dokoti en couleurs, ancrées en bas à gauche et (retournées) en haut à droite.
 * Fixe derrière le contenu, sous les cartes blanches, sans intercepter les clics.
 */
export default function BackgroundDecoration() {
  const pathname = usePathname();
  if (HIDDEN_ON.includes(pathname)) return null;

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <DecoArches
        tone="color"
        className="-bottom-8 -left-8 w-[340px] opacity-[0.22] sm:-bottom-12 sm:-left-12 sm:w-[520px] lg:w-[640px] xl:w-[760px]"
      />
      <DecoArches
        tone="color"
        className="-right-8 -top-8 w-[280px] rotate-180 opacity-[0.18] sm:-right-12 sm:-top-12 sm:w-[440px] lg:w-[560px] xl:w-[660px]"
      />
    </div>
  );
}
