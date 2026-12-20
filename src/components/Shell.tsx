"use client";
import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";
import AppHeader from "./AppHeader";
import AppFooter from "./AppFooter";
import AssistButton from "./AssistButton";
import DokotiaHighlight from "./assistant/DokotiaHighlight";
import MobileTabBar from "./MobileTabBar";
import { SidebarProvider } from "@/lib/useSidebar";
import NotificationProvider from "./notifications/NotificationProvider";

// /login s'affiche sans en-tête, sans barre latérale ni Dokoti Assist.
export default function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname.startsWith("/login")) return <>{children}</>;

  const isMap = pathname === "/carte-missions";
  const cleanPath = pathname.replace(/\/+$/, "");
  const isChat = cleanPath.startsWith("/discussions/") && cleanPath !== "/discussions";
  const isHome = pathname === "/";

  return (
    <NotificationProvider>
      <SidebarProvider>
        <div className={`flex ${isChat ? "h-dvh max-h-dvh overflow-hidden" : "min-h-screen"}`}>
          {/* Barre latérale responsive (tiroir sur mobile/tablette, collante sur desktop lg+) */}
          <Sidebar />

          {/* Colonne de contenu principal */}
          <div className={`flex min-w-0 flex-1 flex-col ${isChat ? "h-dvh max-h-dvh overflow-hidden" : ""}`}>
            {/* En-tête moderne & pro (fixe au-dessus du défilement) */}
            <AppHeader />

            {/* Contenu de page :
                - Conversation : plein écran, sans barre d'onglets (la zone de saisie occupe le bas)
                - Carte : plein écran au-dessus de la barre d'onglets mobile
                - Accueil : commence sous l'en-tête transparent (pt-0)
                - Autres pages : sous l'en-tête fixe (pt-16), avec une marge basse qui libère la barre d'onglets mobile */}
            <main
              className={`isolate min-w-0 flex-1 ${
                isChat
                  ? "mt-16 h-[calc(100dvh-4rem)] max-h-[calc(100dvh-4rem)] min-h-0 flex flex-col p-0 overflow-hidden"
                  : isMap
                  ? "mt-16 h-[calc(100dvh-8rem)] max-h-[calc(100dvh-8rem)] lg:h-[calc(100dvh-4rem)] lg:max-h-[calc(100dvh-4rem)] flex flex-col p-0 overflow-hidden"
                  : isHome
                  ? "pt-0 pb-20 lg:pb-0"
                  : "pt-16 pb-20 lg:pb-0"
              }`}
            >
              {children}
            </main>

            {/* Pied de page (retiré pour la carte et le chat plein écran) */}
            {!isMap && !isChat && <AppFooter />}
          </div>

          {/* Barre d'onglets mobile (< lg) */}
          {!isChat && <MobileTabBar />}

          {/* Assistant flottant (masqué dans le chat pour ne pas masquer le champ d'envoi) */}
          {!isChat && <AssistButton />}
          <DokotiaHighlight />
        </div>
      </SidebarProvider>
    </NotificationProvider>
  );
}
