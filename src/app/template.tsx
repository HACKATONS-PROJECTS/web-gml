"use client";
import { motion } from "framer-motion";
import { usePathname } from "next/navigation";

// Transition de page : le contenu se recrée à chaque navigation, d'où un léger fondu + glissement.
export default function Template({ children }: { children: React.ReactNode }) {
  const path = usePathname().replace(/\/+$/, "");
  // Conversation ouverte : l'enveloppe doit occuper la hauteur de <main> pour que
  // seul le fil de messages défile et que la zone de saisie reste visible en bas.
  const isChat = path.startsWith("/discussions/");
  return (
    <motion.div
      initial={{ opacity: 0, y: isChat ? 0 : 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={isChat ? "flex min-h-0 flex-1 flex-col" : "space-y-5"}
    >
      {children}
    </motion.div>
  );
}
