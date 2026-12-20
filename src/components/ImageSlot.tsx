"use client";
import Image from "next/image";
import { ImagePlus } from "lucide-react";
import { IMAGES, SLOTS, type SlotKey } from "@/lib/images";

/** Cadre d'image : affiche la photo déclarée dans lib/images.ts, sinon un emplacement de substitution. */
export default function ImageSlot({
  slot, src, alt = "", className = "", priority = false, rounded = true, fill = false, children,
}: { slot: SlotKey; src?: string; alt?: string; className?: string; priority?: boolean; rounded?: boolean; fill?: boolean; children?: React.ReactNode }) {
  const meta = SLOTS[slot];
  const url = src ?? IMAGES[slot];
  return (
    <div className={`group/img ${fill ? "absolute inset-0" : "relative"} isolate overflow-hidden bg-ink ${rounded ? "rounded-[10px]" : ""} ${className}`} style={fill ? undefined : { aspectRatio: meta.ratio.replace(" ", "") }}>
      {url ? (
        <Image src={url} alt={alt} fill priority={priority} sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover transition-transform duration-[900ms] ease-[var(--ease-out-expo)] group-hover/img:scale-[1.06]" />
      ) : (
        <div aria-hidden className="absolute inset-0 grid place-items-center text-center"
          style={{
            background:
              "radial-gradient(60% 80% at 30% 20%, rgba(43,102,166,.45), transparent 70%), repeating-linear-gradient(135deg, rgba(255,255,255,.05) 0 2px, transparent 2px 22px), linear-gradient(160deg, #1b1507, #011627)",
          }}>
          <div className="flex flex-col items-center gap-1.5 px-3 text-white/70">
            <ImagePlus size={26} strokeWidth={1.4} className="text-accent" />
            <span className="text-xs font-semibold uppercase tracking-wider">{meta.label}</span>
            <span className="text-xs text-white/45">{meta.size} · {meta.ratio.replace(" / ", ":")}</span>
          </div>
        </div>
      )}
      {/* reflet qui traverse l'image au survol */}
      <span aria-hidden className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-[900ms] ease-[var(--ease-out-expo)] group-hover/img:translate-x-full" />
      {children}
    </div>
  );
}
