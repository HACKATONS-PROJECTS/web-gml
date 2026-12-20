"use client";
import { useState, useCallback, createContext, useContext, useEffect, type ReactNode } from "react";

interface SidebarContextValue {
  // Tiroir mobile (< lg)
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;

  // Mode bureau (lg+) : minimal par défaut (juste les icônes), extensible
  isExpanded: boolean;
  expand: () => void;
  collapse: () => void;
  toggleExpanded: () => void;
}

const SidebarContext = createContext<SidebarContextValue | null>(null);

export function SidebarProvider({ children }: { children: ReactNode }) {
  // Mobile drawer state
  const [isOpen, setIsOpen] = useState(false);
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((v) => !v), []);

  // Bureau : libellés visibles par défaut (plus lisible), réductible aux icônes
  const [isExpanded, setIsExpanded] = useState(true);
  const expand = useCallback(() => setIsExpanded(true), []);
  const collapse = useCallback(() => setIsExpanded(false), []);
  const toggleExpanded = useCallback(() => setIsExpanded((v) => !v), []);

  return (
    <SidebarContext.Provider
      value={{
        isOpen,
        open,
        close,
        toggle,
        isExpanded,
        expand,
        collapse,
        toggleExpanded,
      }}
    >
      {children}
    </SidebarContext.Provider>
  );
}

export function useSidebar(): SidebarContextValue {
  const ctx = useContext(SidebarContext);
  if (!ctx) throw new Error("useSidebar must be used inside <SidebarProvider>");
  return ctx;
}
