import type { Metadata } from "next";
import { Suspense } from "react";
// import { Montserrat } from "next/font/google";
import "./globals.css";
import BackgroundDecoration from "@/components/BackgroundDecoration";
import Shell from "@/components/Shell";
import Providers from "./providers";

// const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });

export const metadata: Metadata = {
  title: "Intranet Dokoti",
  description: "Mieux communiquer pour mieux performer",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // <html lang="fr" className={`${montserrat.variable} antialiased`}>
    <html lang="fr" className={` antialiased`}>
      <body>
        {/* Décor et Shell lisent l'adresse : sous Suspense, les pages à identifiant
            (/discussions/[id]) peuvent quand même avoir une coquille prérendue */}
        <Suspense fallback={null}>
          <BackgroundDecoration />
        </Suspense>
        <Providers>
          <Suspense fallback={<div className="min-h-screen" />}>
            <Shell>{children}</Shell>
          </Suspense>
        </Providers>
      </body>
    </html>
  );
}
