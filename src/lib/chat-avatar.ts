/**
 * Avatar texte des discussions (en attendant les images) :
 * initiales significatives + teinte stable dérivée de l'identifiant.
 */

// Mots ignorés pour les initiales (« Mission · Shooting Corporate » → « SC »)
const STOP_WORDS = new Set([
  "mission", "espace", "d'échange", "échange", "pôle", "projet",
  "de", "du", "des", "la", "le", "les", "et", "à", "au", "aux", "pour", "d", "l",
]);

export function conversationInitials(title: string): string {
  const words = title
    .replace(/[·\-–—|:/]/g, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w && /[\p{L}\p{N}]/u.test(w));
  const meaningful = words.filter((w) => !STOP_WORDS.has(w.toLowerCase()));
  const pool = meaningful.length ? meaningful : words;
  if (pool.length === 0) return "?";
  const first = (w: string) => (w.match(/[\p{L}\p{N}]/u)?.[0] ?? "").toUpperCase();
  if (pool.length === 1) return pool[0].replace(/[^\p{L}\p{N}]/gu, "").slice(0, 2).toUpperCase();
  return first(pool[0]) + first(pool[1]);
}

export function personInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

// Teintes sourdes et lisibles (contraste AA sur le texte), aucune n'imite le bleu réservé aux actions.
const TONES = [
  "bg-[#d6eadc] text-[#1b5233]",
  "bg-[#d7e4f3] text-[#1f4268]",
  "bg-[#f3d9d2] text-[#7a3326]",
  "bg-[#e1d9f2] text-[#45336b]",
  "bg-[#d2eaea] text-[#1a5252]",
  "bg-[#dfe5ea] text-[#334551]",
  "bg-[#efd8ea] text-[#66295c]",
];

export function avatarTone(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return TONES[h % TONES.length];
}
