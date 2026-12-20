import { cn } from "@/lib/materiel/cn";

/** Couleur hex valide (#rrggbb) ou valeur par défaut du backend. */
export const DEFAULT_COULEUR = "#3498db";
export const HEX_RE = /^#[0-9a-fA-F]{6}$/;
export const safeColor = (c: string | null | undefined) => (c && HEX_RE.test(c) ? c : DEFAULT_COULEUR);

// Le champ `icone` accepte « emoji ou classe CSS » : une classe (ex. « fa-camera ») ne peut pas être rendue ici,
// on affiche alors l'initiale du nom.
const looksLikeCssClass = (v: string) => v.length > 3 && /^[a-z0-9 _-]+$/i.test(v);

/** Tuile colorée avec l'icône (emoji/texte court) de la catégorie. */
export function CategorieIcon({ icone, couleur, nom, size = "md", className }: {
  icone?: string; couleur?: string; nom: string; size?: "sm" | "md" | "lg"; className?: string;
}) {
  const color = safeColor(couleur);
  const raw = (icone ?? "").trim();
  const glyph = raw && !looksLikeCssClass(raw) ? raw : (nom.trim()[0] ?? "?").toUpperCase();
  return (
    <span
      aria-hidden
      title={raw || undefined}
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg font-semibold",
        size === "sm" && "size-8 text-sm",
        size === "md" && "size-11 text-xl",
        size === "lg" && "size-14 text-2xl",
        className,
      )}
      style={{ backgroundColor: `${color}26`, color, boxShadow: `inset 0 0 0 1px ${color}55` }}
    >
      <span className="truncate px-0.5">{glyph}</span>
    </span>
  );
}
