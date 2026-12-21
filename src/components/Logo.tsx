import Image from "next/image";
import { tr } from "@/lib/i18n-core";

/**
 * Logo officiel Global Map Lumia (public/logo-gml.png).
 * tone="dark"  : logo posé sur un fond sombre (barre latérale, visuel de connexion) → il reçoit une pastille blanche pour rester lisible ;
 * tone="light" : logo posé sur un fond clair → affiché tel quel.
 */
export default function Logo({ className = "", tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  const img = (
    <Image src="/logo-gml.png" alt={tr("labels.photos.brand")} width={621} height={270} priority className="h-10 w-auto" />
  );
  if (tone === "light") return <span className={`inline-flex ${className}`}>{img}</span>;
  return <span className={`inline-flex rounded-xl bg-white px-2.5 py-1.5 shadow-sm ${className}`}>{img}</span>;
}
