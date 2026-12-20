import type { ReactNode } from "react";
import { ToastProvider } from "@/components/materiel/ui";
import { LocaleBoundary } from "@/components/materiel/layout/LocaleBoundary";
import { MaterielSubNav } from "@/components/materiel/layout/MaterielSubNav";

/** Coquille du module matériel : sous-navigation, notifications et marges communes à toutes les rubriques. */
export default function MaterielLayout({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <div className="mat-scope mx-auto w-full max-w-7xl space-y-6 px-2 py-2 text-fg sm:px-6 lg:px-8">
        <LocaleBoundary>
          {/* <MaterielSubNav /> */}
          {children}
        </LocaleBoundary>
      </div>
    </ToastProvider>
  );
}
