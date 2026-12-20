/**
 * Motif de courbes de niveau (public/images/deco-topo*.svg), clin d'œil à la cartographie et à la photogrammétrie par drone.
 * Nom de fichier conservé pour ne pas toucher aux pages qui l'importent.
 * - tone="color" : traits bleu clair, pour les fonds sombres (connexion, accueil, barre latérale) ;
 * - tone="gold"  : l'image sert de masque teinté au bleu de la charte, pour un rappel ton sur ton discret sur fond clair.
 * Le placement (position, taille, opacité, rotation) est donné par `className`.
 */
export default function DecoArches({ tone = "gold", className = "" }: { tone?: "color" | "gold"; className?: string }) {
  const base = `pointer-events-none absolute aspect-[577/324] select-none ${className}`;

  if (tone === "color") {
    return (
      <div
        aria-hidden
        className={`${base} bg-contain bg-left-bottom bg-no-repeat`}
        style={{ backgroundImage: "url('/images/deco-topo-light.svg')" }}
      />
    );
  }

  return (
    <div
      aria-hidden
      className={`${base} bg-accent`}
      style={{
        maskImage: "url('/images/deco-topo.svg')",
        WebkitMaskImage: "url('/images/deco-topo.svg')",
        maskSize: "contain",
        WebkitMaskSize: "contain",
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
        maskPosition: "left bottom",
        WebkitMaskPosition: "left bottom",
      }}
    />
  );
}
