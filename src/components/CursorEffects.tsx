"use client";
import { useEffect } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

/** Effets de curseur (souris uniquement, jamais sur tactile) :
 *  – un halo doré qui suit le pointeur avec un léger retard et grossit sur les éléments cliquables ;
 *  – un spot lumineux à l'intérieur des cartes en verre (variables CSS --mx / --my). */
export default function CursorEffects() {
  const x = useMotionValue(-200);
  const y = useMotionValue(-200);
  const opacity = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 420, damping: 36, mass: 0.5 });
  const sy = useSpring(y, { stiffness: 420, damping: 36, mass: 0.5 });
  const scale = useSpring(1, { stiffness: 300, damping: 22 });

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;

    const move = (e: PointerEvent) => {
      const t = e.target instanceof Element ? e.target : null;
      if (!reduce) {
        x.set(e.clientX); y.set(e.clientY); opacity.set(1);
        scale.set(t?.closest("a, button, [role='button'], input, select, textarea, label, summary") ? 1.9 : 1);
      }
      const card = t?.closest<HTMLElement>(".card, .glass");
      if (card) {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const r = card.getBoundingClientRect();
          card.style.setProperty("--mx", `${e.clientX - r.left}px`);
          card.style.setProperty("--my", `${e.clientY - r.top}px`);
        });
      }
    };
    const hide = () => opacity.set(0);
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", hide);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", hide);
    };
  }, [x, y, opacity, scale]);

  return (
    <motion.div aria-hidden style={{ x: sx, y: sy, opacity }} className="pointer-events-none fixed left-0 top-0 z-[9999] hidden [@media(hover:hover)_and_(pointer:fine)]:block">
      <motion.div style={{ scale }} className="-ml-[18px] -mt-[18px] size-9 rounded-full border border-accent/70 bg-accent/10 shadow-[0_0_28px_6px_rgba(43,102,166,0.28)]" />
    </motion.div>
  );
}
