const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"; // sans 0/O/1/l/I

// Démo uniquement : en production, le mot de passe temporaire est généré par l'API (FastAPI),
// haché en base, et renvoyé une seule fois à l'administrateur.
export function generatePassword(length = 12): string {
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}
