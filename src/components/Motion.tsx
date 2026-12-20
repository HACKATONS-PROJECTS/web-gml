"use client";
import { useEffect, useRef } from "react";
import { animate, motion, useReducedMotion, type HTMLMotionProps, type Variants } from "framer-motion";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Apparition douce (fondu + léger glissement) quand l'élément entre dans l'écran. */
export function Reveal({ delay = 0, y = 16, className, children, ...rest }: { delay?: number; y?: number } & HTMLMotionProps<"div">) {
  return (
    <motion.div initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.6, delay, ease: EASE }} className={className} {...rest}>{children}</motion.div>
  );
}

const container: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } } };
const item: Variants = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } } };

/** Conteneur dont les enfants <StaggerItem> apparaissent l'un après l'autre. */
export function Stagger({ className, children, ...rest }: HTMLMotionProps<"div">) {
  return <motion.div variants={container} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-40px" }} className={className} {...rest}>{children}</motion.div>;
}
export function StaggerItem({ className, children, ...rest }: HTMLMotionProps<"div">) {
  return <motion.div variants={item} className={className} {...rest}>{children}</motion.div>;
}

/** Compteur animé (sans re-rendu React : le texte est mis à jour directement). */
export function CountUp({ to, suffix = "" }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduce) { el.textContent = `${to}${suffix}`; return; }
    const c = animate(0, to, { duration: 1.2, ease: "easeOut", onUpdate: (v) => { el.textContent = `${Math.round(v)}${suffix}`; } });
    return () => c.stop();
  }, [to, suffix, reduce]);
  return <span ref={ref}>{`${to}${suffix}`}</span>;
}
