"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Contact,
  FileText,
  Lightbulb,
  MapPinned,
  MessageSquare,
  Newspaper,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { NAV } from "@/lib/nav";
import { useQuery } from "@tanstack/react-query";
import { accountsApi, contentApi } from "@/lib/api";
import { gedApi } from "@/lib/api/documents";
import { fullName, staffOnly } from "@/lib/directory";
import { useDebounced } from "@/lib/useDebounced";
import { useConversations } from "@/lib/useDiscussions";
import { KIND_LABEL } from "@/lib/api/discussions";
import { useTranslation } from "@/lib/i18n";

type SearchCategory = "all" | "nav" | "news" | "docs" | "missions" | "people";

interface SearchItem {
  id: string;
  title: string;
  category: "Navigation" | "Actualités" | "Documents" | "Missions" | "Collaborateurs";
  description?: string;
  href: string;
  icon: typeof Search;
  tag?: string;
}

export function SearchButton({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("searchModal.buttonTitle", "Rechercher (Ctrl + K)")}
        title={t("searchModal.buttonTitle", "Rechercher (Ctrl + K)")}
        className={`group relative flex size-10 items-center justify-center rounded-xl border border-line bg-white text-ink transition-all duration-200 hover:border-accent/50 hover:bg-paper active:scale-95 ${className}`}
      >
        <Search size={18} className="transition-transform duration-200 group-hover:scale-110" />
        <span className="sr-only">{t("header.search", "Rechercher")}</span>
      </button>

      <SearchModal isOpen={open} onClose={() => setOpen(false)} />
    </>
  );
}

export default function SearchModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<SearchCategory>("all");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const { conversations } = useConversations();

  // Données réelles (aucune liste écrite en dur), chargées seulement quand la recherche est ouverte.
  const debounced = useDebounced(query.trim());
  const newsQ = useQuery({ queryKey: ["search", "news"], queryFn: contentApi.news, enabled: isOpen, staleTime: 60_000 });
  const missionsQ = useQuery({ queryKey: ["search", "missions"], queryFn: contentApi.missions, enabled: isOpen, staleTime: 60_000 });
  const peopleQ = useQuery({ queryKey: ["search", "people"], queryFn: accountsApi.allUsers, enabled: isOpen, staleTime: 5 * 60_000 });
  const docsQ = useQuery({
    queryKey: ["search", "docs", debounced],
    queryFn: () => gedApi.list({ search: debounced }),
    enabled: isOpen && debounced.length >= 2, // recherche côté serveur : tous les documents, pas seulement la 1re page
    staleTime: 30_000,
  });

  // Focus input automatically on open
  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setSelectedIndex(0);
      const timer = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "";
      };
    }
  }, [isOpen]);

  const allItems: SearchItem[] = useMemo(() => {
    const list: SearchItem[] = [];

    // 1. Pages de navigation
    NAV.forEach((item) => {
      list.push({
        id: `nav-${item.href}`,
        title: item.translationKey ? t(item.translationKey, item.label) : item.label,
        category: "Navigation",
        description: t("searchModal.quickAccess"),
        href: item.href,
        icon: item.icon,
        tag: t("searchModal.page"),
      });
    });

    // 2. Actualités
    (newsQ.data ?? []).forEach((n) => {
      list.push({
        id: `news-${n.id}`,
        title: n.title,
        category: "Actualités",
        description: n.meta,
        href: "/actualites",
        icon: Newspaper,
        tag: n.tag,
      });
    });

    // 3. Documents
    (docsQ.data?.results ?? []).forEach((d) => {
      list.push({
        id: `doc-${d.id_document}`,
        title: d.titre,
        category: "Documents",
        description: [d.departement_nom, d.auteur_nom].filter(Boolean).join(" · "),
        href: "/documents",
        icon: FileText,
        tag: d.statut,
      });
    });

    // 4. Missions
    (missionsQ.data ?? []).forEach((m) => {
      list.push({
        id: `mission-${m.id}`,
        title: m.title,
        category: "Missions",
        description: [m.info, m.team].filter(Boolean).join(" · "),
        href: "/carte-missions",
        icon: MapPinned,
        tag: m.status === "en_cours" ? t("labels.missionStatus.en_cours") : m.status === "a_venir" ? t("labels.missionStatus.a_venir") : t("tasks.status.terminee"),
      });
    });

    // 5. Collaborateurs
    staffOnly(peopleQ.data ?? []).forEach((u) => {
      list.push({
        id: `person-${u.id_utilisateur}`,
        title: fullName(u),
        category: "Collaborateurs",
        description: u.fonction,
        href: "/annuaire",
        icon: Contact,
        tag: u.departements?.[0],
      });
    });

    // 6. Espaces d'échanges & Discussions
    conversations.forEach((conv) => {
      list.push({
        id: `conv-${conv.id}`,
        title: conv.title,
        category: "Navigation",
        description: conv.description || conv.context || KIND_LABEL[conv.kind],
        href: `/discussions/${conv.id}`,
        icon: MessageSquare,
        tag: KIND_LABEL[conv.kind],
      });
    });

    return list;
  }, [conversations, t, newsQ.data, missionsQ.data, peopleQ.data, docsQ.data]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allItems.filter((item) => {
      const matchCat =
        activeCategory === "all"
          ? true
          : activeCategory === "nav"
          ? item.category === "Navigation"
          : activeCategory === "news"
          ? item.category === "Actualités"
          : activeCategory === "docs"
          ? item.category === "Documents"
          : activeCategory === "missions"
          ? item.category === "Missions"
          : item.category === "Collaborateurs";

      if (!matchCat) return false;
      if (!q) return true;

      return (
        item.title.toLowerCase().includes(q) ||
        (item.description && item.description.toLowerCase().includes(q)) ||
        (item.tag && item.tag.toLowerCase().includes(q))
      );
    });
  }, [allItems, query, activeCategory]);

  const handleSelect = (item: SearchItem) => {
    onClose();
    router.push(item.href);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < filteredItems.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : filteredItems.length - 1));
    } else if (e.key === "Enter" && filteredItems[selectedIndex]) {
      e.preventDefault();
      handleSelect(filteredItems[selectedIndex]);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t("searchModal.aria")}
          className="fixed inset-0 z-60 flex items-start justify-center p-4 pt-16 sm:pt-24"
        >
          {/* Backdrop avec flou subtil */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm h-screen z-50"
          />

          {/* Modal box */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -12 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border z-60 border-accent/30 bg-white/95 shadow-xl backdrop-blur-xl"
          >
            {/* Header avec input */}
            <div className="flex items-center gap-3 border-b border-line px-4 py-3.5 sm:px-6">
              <Search size={20} className="shrink-0 text-accent-dark" />
              <input
                ref={inputRef}
                id={inputId}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                onKeyDown={handleKeyDown}
                placeholder={t("searchModal.placeholder", "Rechercher une note, un document, un collègue, une mission...")}
                className="w-full bg-transparent text-base font-medium text-ink placeholder:text-soft/60 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    inputRef.current?.focus();
                  }}
                  className="rounded-md p-1 text-soft hover:bg-neutral-100 hover:text-ink"
                  aria-label={t("searchModal.clear")}
                >
                  <X size={16} />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="flex size-7 items-center justify-center rounded-lg border border-neutral-200 text-xs font-semibold text-soft hover:bg-neutral-100"
                aria-label={t("common.close")}
              >
                Esc
              </button>
            </div>

            {/* Filtres par catégorie */}
            <div className="flex items-center gap-1.5 overflow-x-auto border-b border-line bg-paper px-4 py-2 text-xs sm:px-6">
              <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-soft">
                {t("searchModal.filterLabel", "Filtrer :")}
              </span>
              {(
                [
                  { id: "all", label: t("searchModal.catAll", "Tout") },
                  { id: "news", label: t("searchModal.catNews", "Actualités") },
                  { id: "docs", label: t("searchModal.catDocs", "Documents") },
                  { id: "people", label: t("searchModal.catPeople", "Collaborateurs") },
                  { id: "missions", label: t("searchModal.catMissions", "Missions") },
                  { id: "nav", label: t("searchModal.catNav", "Rubriques") },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat.id);
                    setSelectedIndex(0);
                  }}
                  className={`rounded-full px-2.5 py-1 my-3 font-medium transition-colors ${
                    activeCategory === cat.id
                      ? "bg-ink text-accent-light"
                      : "text-soft hover:bg-accent/15 hover:text-ink"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Liste des résultats */}
            <div className="flex-1 overflow-y-auto p-2 sm:p-3">
              {filteredItems.length === 0 ? (
                <div className="py-12 text-center">
                  <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-accent/10 text-accent-dark">
                    <Search size={22} />
                  </div>
                  <p className="font-medium text-ink">{t("searchModal.noResults", { q: query })}</p>
                  <p className="mt-1 text-xs text-soft">
                    {t("searchModal.noResultsHint")}
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  {filteredItems.slice(0, 15).map((item, index) => {
                    const Icon = item.icon;
                    const isSelected = index === selectedIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelect(item)}
                        onMouseEnter={() => setSelectedIndex(index)}
                        className={`group flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors sm:p-3 ${
                          isSelected ? "bg-accent/15 text-ink" : "hover:bg-neutral-100/80 text-ink"
                        }`}
                      >
                        <div
                          className={`flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                            isSelected
                              ? "bg-ink text-accent-light"
                              : "bg-white text-soft border border-neutral-200"
                          }`}
                        >
                          <Icon size={18} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate font-semibold text-sm leading-snug">
                              {item.title}
                            </span>
                            {item.tag && (
                              <span className="tag shrink-0 bg-white/80 border border-accent/30 text-xs text-accent-dark py-0 px-2">
                                {item.tag}
                              </span>
                            )}
                          </div>
                          {item.description && (
                            <p className="truncate text-xs text-soft mt-0.5">{item.description}</p>
                          )}
                        </div>
                        <div className="hidden sm:flex items-center text-xs font-medium text-accent-dark opacity-0 group-hover:opacity-100 transition-opacity">
                          {t("searchModal.open")} <ArrowRight size={14} className="ml-1" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer clavier */}
            <div className="flex items-center justify-between border-t border-line bg-paper px-4 py-2.5 text-xs text-soft sm:px-6">
              <span className="flex items-center gap-2">
                <kbd className="rounded border border-neutral-300 bg-white px-1.5 py-0.5 font-mono text-xs text-ink shadow-xs">
                  ↑
                </kbd>
                <kbd className="rounded border border-neutral-300 bg-white px-1.5 py-0.5 font-mono text-xs text-ink shadow-xs">
                  ↓
                </kbd>
                {t("searchModal.toNavigate", "pour naviguer")}
              </span>
              <span className="flex items-center gap-2">
                <kbd className="rounded border border-neutral-300 bg-white px-1.5 py-0.5 font-mono text-xs text-ink shadow-xs">
                  ↵
                </kbd>
                {t("searchModal.toSelect", "pour sélectionner")}
              </span>
              <span className="flex items-center gap-2">
                <kbd className="rounded border border-neutral-300 bg-white px-1.5 py-0.5 font-mono text-xs text-ink shadow-xs">
                  Esc
                </kbd>
                {t("searchModal.toClose", "pour fermer")}
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
