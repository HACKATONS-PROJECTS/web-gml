/**
 * Logo Global Map Lumia (drone + sigle GML), reconstitué en SVG/texte à partir de la charte du site vitrine.
 * Pour utiliser le fichier officiel : déposer le SVG/PNG dans /public et remplacer le contenu de ce composant par un <Image />.
 */
export function DroneMark({ className = "", color = "currentColor" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 64 40" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" aria-hidden className={className}>
      {/* bras et rotors */}
      <ellipse cx="12" cy="9" rx="10" ry="5.5" />
      <ellipse cx="52" cy="9" rx="10" ry="5.5" />
      <ellipse cx="14" cy="29" rx="9" ry="4.5" />
      <ellipse cx="50" cy="29" rx="9" ry="4.5" />
      <path d="M20 12 L28 20 M44 12 L36 20 M22 27 L28 23 M42 27 L36 23" />
      {/* nacelle caméra */}
      <circle cx="32" cy="27" r="6.5" />
      <circle cx="32" cy="27" r="2.4" fill={color} stroke="none" />
    </svg>
  );
}

export default function Logo({ subtitle = "Global Map Lumia", className = "", tone = "dark" }: { subtitle?: string; className?: string; tone?: "dark" | "light" }) {
  // tone="dark" : logo posé sur fond sombre (bleus clairs) ; tone="light" : sur fond clair (bleus de la charte)
  const mark = tone === "dark" ? "#4ea0dc" : "#2b66a6";
  const letters = tone === "dark" ? "#5b8fc4" : "#2b66a6";
  const sub = tone === "dark" ? "#4ea0dc" : "#1d4c82";
  return (
    <div className={`flex items-center gap-2.5 leading-none ${className}`} role="img" aria-label="Logo Global Map Lumia">
      <DroneMark className="h-8 w-12 shrink-0" color={mark} />
      <div className="flex flex-col">
        <span className="font-display text-[26px] font-extrabold leading-[0.9] tracking-[0.04em]" style={{ color: letters }}>
          GML
        </span>
        <span className="mt-1 font-display text-[10.5px] font-bold uppercase tracking-[0.06em]" style={{ color: sub }}>
          {subtitle}
        </span>
      </div>
    </div>
  );
}
