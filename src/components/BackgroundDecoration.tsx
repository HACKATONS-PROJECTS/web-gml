"use client";

import { usePathname } from "next/navigation";

/** Page qui occupe tout l'écran et ne doit pas recevoir de décor. */
const HIDDEN_ON = ["/carte-missions"];

export default function BackgroundDecoration() {
  const pathname = usePathname();
  if (HIDDEN_ON.includes(pathname)) return null;

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div
        className="absolute -bottom-16 -right-16 aspect-square w-[280px] bg-contain bg-no-repeat opacity-[0.08] sm:w-[360px] lg:w-[440px]"
        style={{ backgroundImage: "url('/images/drone-2.png')" }}
      />
    </div>
  );
}
