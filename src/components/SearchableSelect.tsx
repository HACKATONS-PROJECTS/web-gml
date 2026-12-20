"use client";
import { tr } from "@/lib/i18n-core";

import React, {
  useState,
  useRef,
  useEffect,
  useMemo,
  useId,
  useCallback,
} from "react";
import {
  Check,
  ChevronDown,
  Search,
  X,
  CheckSquare,
  Square,
  AlertCircle,
} from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  sublabel?: string;
  badge?: string;
  badgeColor?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export type RawOption = SelectOption | string;

export interface SearchableSelectProps {
  options: RawOption[];
  value?: string | string[];
  onChange: (value: any) => void;
  multiple?: boolean;
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  required?: boolean;
  clearable?: boolean;
  id?: string;
  name?: string;
  label?: string;
  hint?: string;
  error?: string;
  className?: string;
  maxDisplayedChips?: number;
  emptyMessage?: string;
}

/**
 * Normalise une chaîne en supprimant les accents pour une recherche tolérante.
 * Ex : "Yaoundé" -> "yaounde", "Événement" -> "evenement"
 */
function normalizeStr(str: string): string {
  return (str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export default function SearchableSelect({
  options,
  value,
  onChange,
  multiple = false,
  placeholder = tr("select.placeholder"),
  searchPlaceholder = tr("select.search"),
  disabled = false,
  required = false,
  clearable = true,
  id: explicitId,
  name,
  label,
  hint,
  error,
  className = "",
  maxDisplayedChips = 2,
  emptyMessage = tr("select.empty"),
}: SearchableSelectProps) {
  const generatedId = useId();
  const selectId = explicitId || generatedId;
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [menuPos, setMenuPos] = useState<React.CSSProperties | null>(null);

  // Le menu est un popover : il passe dans la top layer, au-dessus des <dialog> modaux,
  // sans être rogné par leur overflow ni créer de barre de défilement.
  const placeMenu = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const gap = 6;
    const margin = 8;
    const spaceBelow = window.innerHeight - rect.bottom - gap - margin;
    const spaceAbove = rect.top - gap - margin;
    const openUp = spaceBelow < 240 && spaceAbove > spaceBelow;
    const width = Math.min(Math.max(rect.width, 240), window.innerWidth - 2 * margin);
    const left = Math.min(Math.max(rect.left, margin), window.innerWidth - width - margin);
    setMenuPos({
      left,
      right: "auto",
      width,
      maxHeight: Math.min(384, openUp ? spaceAbove : spaceBelow),
      top: openUp ? "auto" : rect.bottom + gap,
      bottom: openUp ? window.innerHeight - rect.top + gap : "auto",
    });
  }, []);

  useEffect(() => {
    const menu = menuRef.current;
    if (!isOpen || !menu) return;
    placeMenu();
    if (!menu.matches(":popover-open")) menu.showPopover?.();
    window.addEventListener("resize", placeMenu);
    window.addEventListener("scroll", placeMenu, true);
    return () => {
      window.removeEventListener("resize", placeMenu);
      window.removeEventListener("scroll", placeMenu, true);
      if (menu.matches(":popover-open")) menu.hidePopover();
      setMenuPos(null);
    };
  }, [isOpen, placeMenu]);

  // Normalisation des options
  const normalizedOptions: SelectOption[] = useMemo(() => {
    return (options || []).map((opt) => {
      if (typeof opt === "string") {
        return { value: opt, label: opt };
      }
      return opt;
    });
  }, [options]);

  // Valeurs sélectionnées sous forme de Set
  const selectedValues = useMemo<Set<string>>(() => {
    if (multiple) {
      if (Array.isArray(value)) return new Set(value.map(String));
      if (value) return new Set([String(value)]);
      return new Set();
    }
    return value ? new Set([String(value)]) : new Set();
  }, [value, multiple]);

  // Filtrage des options selon la recherche
  const filteredOptions = useMemo(() => {
    if (!searchTerm.trim()) return normalizedOptions;
    const term = normalizeStr(searchTerm.trim());
    return normalizedOptions.filter((opt) => {
      const matchLabel = normalizeStr(opt.label).includes(term);
      const matchSub = opt.sublabel && normalizeStr(opt.sublabel).includes(term);
      const matchBadge = opt.badge && normalizeStr(opt.badge).includes(term);
      const matchVal = normalizeStr(opt.value).includes(term);
      return matchLabel || matchSub || matchBadge || matchVal;
    });
  }, [normalizedOptions, searchTerm]);

  // Objets d'options actuellement sélectionnés
  const selectedOptions = useMemo(() => {
    return normalizedOptions.filter((opt) => selectedValues.has(opt.value));
  }, [normalizedOptions, selectedValues]);

  // Fermer le dropdown au clic extérieur
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Focus sur la recherche à l'ouverture
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    } else {
      setSearchTerm("");
    }
  }, [isOpen]);

  // Gestion de la touche Échap
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        e.stopPropagation();
        setIsOpen(false);
      } else if (e.key === "Enter" && !isOpen) {
        e.preventDefault();
        setIsOpen(true);
      }
    },
    [isOpen]
  );

  // Sélection / Désélection d'une option
  const handleToggleOption = (val: string, isDisabled?: boolean) => {
    if (isDisabled) return;

    if (multiple) {
      const next = new Set(selectedValues);
      if (next.has(val)) {
        next.delete(val);
      } else {
        next.add(val);
      }
      onChange(Array.from(next));
    } else {
      onChange(val);
      setIsOpen(false);
    }
  };

  // Suppression d'un badge sélectionné
  const handleRemoveChip = (val: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (multiple) {
      const next = new Set(selectedValues);
      next.delete(val);
      onChange(Array.from(next));
    } else {
      onChange("");
    }
  };

  // Vider toute la sélection
  const handleClearAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(multiple ? [] : "");
  };

  // Tout sélectionner (mode multiple)
  const handleSelectAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    const available = filteredOptions
      .filter((o) => !o.disabled)
      .map((o) => o.value);
    const merged = new Set([...Array.from(selectedValues), ...available]);
    onChange(Array.from(merged));
  };

  // Tout désélectionner (mode multiple)
  const handleDeselectAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange([]);
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full text-left font-sans ${className}`}
      onKeyDown={handleKeyDown}
    >
      {label && (
        <label
          htmlFor={selectId}
          className="mb-1 block text-[13px] font-semibold text-ink"
        >
          {label} {required && <span className="text-urgent">*</span>}
        </label>
      )}

      {/* Bouton déclencheur */}
      <button
        ref={triggerRef}
        type="button"
        id={selectId}
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`group flex min-h-[2.5rem] w-full items-center justify-between gap-2 rounded-xl border bg-surface px-3 py-1.5 text-sm transition-all focus:outline-none ${
          disabled
            ? "cursor-not-allowed border-line bg-paper/50 opacity-60"
            : isOpen
            ? "border-accent ring-2 ring-accent/20 shadow-sm"
            : error
            ? "border-red-300 ring-1 ring-red-200"
            : "border-line/90 hover:border-accent/60 focus:border-accent focus:ring-2 focus:ring-accent/20"
        }`}
      >
        <div className="flex flex-1 flex-wrap items-center gap-1.5 overflow-hidden">
          {selectedOptions.length === 0 ? (
            <span className="text-soft/75 text-sm truncate">{placeholder}</span>
          ) : multiple ? (
            <div className="flex flex-wrap items-center gap-1.5 py-0.5">
              {selectedOptions.slice(0, maxDisplayedChips).map((opt) => (
                <span
                  key={opt.value}
                  className="inline-flex items-center gap-1 rounded-lg bg-accent/10 border border-accent/30 px-2 py-0.5 text-xs font-medium text-ink transition-colors"
                >
                  {opt.icon && <span className="shrink-0">{opt.icon}</span>}
                  <span className="max-w-[120px] sm:max-w-[180px] truncate">
                    {opt.label}
                  </span>
                  {!disabled && (
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => handleRemoveChip(opt.value, e)}
                      aria-label={`Retirer ${opt.label}`}
                      className="grid size-3.5 place-items-center rounded-full hover:bg-accent/30 text-soft hover:text-ink cursor-pointer"
                    >
                      <X size={10} />
                    </span>
                  )}
                </span>
              ))}
              {selectedOptions.length > maxDisplayedChips && (
                <span className="rounded-lg bg-paper border border-line px-1.5 py-0.5 text-[11px] font-semibold text-soft">
                  +{selectedOptions.length - maxDisplayedChips} autres
                </span>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 truncate">
              {selectedOptions[0]?.icon && (
                <span className="shrink-0 text-accent-dark">
                  {selectedOptions[0].icon}
                </span>
              )}
              <span className="font-medium text-ink truncate">
                {selectedOptions[0]?.label}
              </span>
              {selectedOptions[0]?.badge && (
                <span className="shrink-0 rounded-md bg-paper border border-line px-1.5 py-0.2 text-[10px] font-medium text-soft">
                  {selectedOptions[0].badge}
                </span>
              )}
              {selectedOptions[0]?.sublabel && (
                <span className="shrink-0 text-xs text-soft hidden sm:inline truncate">
                  ({selectedOptions[0].sublabel})
                </span>
              )}
            </div>
          )}
        </div>

        {/* Contrôles à droite */}
        <div className="flex shrink-0 items-center gap-1 text-soft">
          {clearable && selectedOptions.length > 0 && !disabled && (
            <span
              role="button"
              tabIndex={0}
              onClick={handleClearAll}
              aria-label={tr("select.clearSelection")}
              className="grid size-5 place-items-center rounded-full hover:bg-paper text-soft hover:text-ink transition-colors cursor-pointer"
            >
              <X size={13} />
            </span>
          )}
          <ChevronDown
            size={16}
            className={`transition-transform duration-200 text-soft/80 group-hover:text-ink ${
              isOpen ? "rotate-180 text-accent-dark" : ""
            }`}
          />
        </div>
      </button>

      {/* Menu déroulant de recherche et options */}
      {isOpen && (
        <div
          ref={menuRef}
          popover="manual"
          role="listbox"
          aria-multiselectable={multiple}
          className="m-0 overflow-hidden rounded-2xl border border-accent/35 bg-surface/98 backdrop-blur-xl shadow-2xl p-2 text-ink animation-pop"
          style={{
            position: "fixed",
            ...menuPos,
            visibility: menuPos ? "visible" : "hidden",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* Barre de recherche intégrée */}
          <div className="relative shrink-0 pb-2 border-b border-line/70">
            <div className="relative flex items-center">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 text-soft/70"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full rounded-xl border border-line/80 bg-paper/60 py-1.5 pl-9 pr-8 text-xs sm:text-sm text-ink placeholder:text-soft/60 focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/20 transition-all"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="absolute right-2 grid size-5 place-items-center rounded-full text-soft hover:bg-paper hover:text-ink"
                  aria-label={tr("common.clearSearch")}
                >
                  <X size={12} />
                </button>
              )}
            </div>

            {/* Actions rapides multi-sélection */}
            {multiple && filteredOptions.length > 0 && (
              <div className="mt-2 flex items-center justify-between px-1 text-[11px] text-soft">
                <span>
                  {tr("chat.create.selected", { count: selectedValues.size })}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSelectAll}
                    className="font-medium text-accent-dark hover:underline"
                  >
                    {tr("select.checkAll")}
                  </button>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={handleDeselectAll}
                    className="hover:underline"
                  >
                    {tr("searchModal.clear")}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Liste déroulante des options */}
          <div className="mt-1.5 flex-1 overflow-y-auto space-y-0.5 pr-0.5 sidebar-scroll">
            {filteredOptions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-6 px-3 text-center text-soft">
                <AlertCircle size={20} className="mb-1 text-soft/50" />
                <p className="text-xs font-medium">{emptyMessage}</p>
                {searchTerm && (
                  <p className="mt-0.5 text-[11px] text-soft/70 truncate max-w-[200px]">
                    {tr("select.forQuery", { q: searchTerm })}
                  </p>
                )}
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = selectedValues.has(opt.value);
                return (
                  <button
                    type="button"
                    key={opt.value}
                    role="option"
                    aria-selected={isSelected}
                    disabled={opt.disabled}
                    onClick={() => handleToggleOption(opt.value, opt.disabled)}
                    className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs sm:text-sm transition-all ${
                      opt.disabled
                        ? "cursor-not-allowed opacity-40 bg-transparent"
                        : isSelected
                        ? "bg-accent/10 font-semibold text-ink border border-accent/20"
                        : "text-ink hover:bg-paper/80 active:bg-sand/40 border border-transparent"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      {multiple ? (
                        <span
                          className={`grid size-4 shrink-0 place-items-center rounded border transition-colors ${
                            isSelected
                              ? "border-accent bg-accent text-white"
                              : "border-line bg-surface"
                          }`}
                        >
                          {isSelected && <Check size={11} strokeWidth={3} />}
                        </span>
                      ) : (
                        opt.icon && (
                          <span className="shrink-0 text-accent-dark">
                            {opt.icon}
                          </span>
                        )
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 truncate">
                          <span className="truncate">{opt.label}</span>
                          {opt.badge && (
                            <span
                              className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-medium ${
                                opt.badgeColor ||
                                "bg-paper text-soft border border-line"
                              }`}
                            >
                              {opt.badge}
                            </span>
                          )}
                        </div>
                        {opt.sublabel && (
                          <p className="text-[11px] font-normal text-soft truncate mt-0.5">
                            {opt.sublabel}
                          </p>
                        )}
                      </div>
                    </div>

                    {!multiple && isSelected && (
                      <Check
                        size={15}
                        strokeWidth={2.5}
                        className="shrink-0 text-accent-dark"
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Message d'erreur ou d'aide */}
      {error ? (
        <p className="mt-1 text-xs text-urgent">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-soft">{hint}</p>
      ) : null}
    </div>
  );
}
