"use client";

import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useId,
} from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { MoreVertical } from "lucide-react";

export type TableActionVariant = "default" | "danger" | "success" | "warning" | "primary";

export interface TableActionItem {
  key?: string;
  label: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
  disabledReason?: string;
  variant?: TableActionVariant;
  divider?: boolean;
  className?: string;
}

export type TableActionProp = TableActionItem | null | undefined | false;

export interface TableActionsMenuProps {
  items: TableActionProp[];
  triggerLabel?: string;
  triggerClassName?: string;
  align?: "left" | "right";
}

const VARIANT_STYLES: Record<TableActionVariant, string> = {
  default: "text-ink hover:bg-sand/60 focus:bg-sand/60",
  danger: "text-rose-600 hover:bg-rose-50 hover:text-rose-700 focus:bg-rose-50 focus:text-rose-700",
  success: "text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 focus:bg-emerald-50 focus:text-emerald-800",
  warning: "text-amber-700 hover:bg-amber-50 hover:text-amber-800 focus:bg-amber-50 focus:text-amber-800",
  primary: "text-accent-dark hover:bg-accent/10 hover:text-accent-dark focus:bg-accent/10",
};

export default function TableActionsMenu({
  items,
  triggerLabel = "Actions",
  triggerClassName = "",
  align = "right",
}: TableActionsMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<React.CSSProperties | null>(null);
  const [mounted, setMounted] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  // Filter out any false, null or undefined items
  const validItems = items.filter((item): item is TableActionItem => Boolean(item));

  useEffect(() => {
    setMounted(true);
  }, []);

  const placeMenu = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();

    // If trigger has scrolled out of viewport, close menu
    if (rect.bottom < 0 || rect.top > window.innerHeight) {
      setIsOpen(false);
      return;
    }

    const gap = 4;
    const margin = 8;
    const minWidth = 180;

    const spaceBelow = window.innerHeight - rect.bottom - gap - margin;
    const spaceAbove = rect.top - gap - margin;
    const estimatedHeight = validItems.length * 36 + 16;
    const openUp = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

    let left: number | undefined;
    let right: number | undefined;

    if (align === "left") {
      left = Math.max(margin, Math.min(rect.left, window.innerWidth - minWidth - margin));
    } else {
      const calculatedRight = window.innerWidth - rect.right;
      right = Math.max(margin, Math.min(calculatedRight, window.innerWidth - minWidth - margin));
    }

    setMenuPos({
      position: "fixed",
      top: openUp ? undefined : rect.bottom + gap,
      bottom: openUp ? window.innerHeight - rect.top + gap : undefined,
      left,
      right,
      minWidth: `${minWidth}px`,
      maxWidth: "calc(100vw - 16px)",
      zIndex: 9999,
    });
  }, [align, validItems.length]);

  useEffect(() => {
    if (!isOpen) {
      setMenuPos(null);
      return;
    }

    placeMenu();

    const handleScrollOrResize = () => {
      placeMenu();
    };

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [isOpen, placeMenu]);

  // If there are no items to show, don't render anything
  if (validItems.length === 0) {
    return null;
  }

  const handleItemClick = (item: TableActionItem) => {
    if (item.disabled) return;
    setIsOpen(false);
    item.onClick?.();
  };

  return (
    <div className="relative inline-flex items-center justify-end">
      <button
        ref={triggerRef}
        type="button"
        id={menuId}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={triggerLabel}
        title={triggerLabel}
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        className={`inline-flex size-8 items-center justify-center rounded-lg border text-soft transition-all hover:bg-sand/60 hover:text-ink focus:outline-none focus:ring-2 focus:ring-accent/30 active:scale-95 ${
          isOpen
            ? "border-line bg-sand/80 text-ink shadow-xs"
            : "border-transparent hover:border-line/70"
        } ${triggerClassName}`}
      >
        <MoreVertical size={16} aria-hidden="true" />
      </button>

      {mounted && isOpen && menuPos &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-labelledby={menuId}
            style={menuPos}
            className="animate-in fade-in zoom-in-95 duration-100 flex flex-col rounded-xl border border-line bg-surface/98 p-1 text-xs shadow-xl backdrop-blur-md"
            onClick={(e) => e.stopPropagation()}
          >
            {validItems.map((item, idx) => {
              const variant = item.variant ?? "default";
              const variantClass = VARIANT_STYLES[variant];
              const disabledClass = item.disabled
                ? "opacity-45 cursor-not-allowed hover:bg-transparent"
                : "cursor-pointer";

              const content = (
                <>
                  {item.icon && (
                    <span className="shrink-0 size-4 flex items-center justify-center">
                      {item.icon}
                    </span>
                  )}
                  <span className="truncate">{item.label}</span>
                </>
              );

              return (
                <React.Fragment key={item.key ?? `${item.label}-${idx}`}>
                  {item.divider && <div className="my-1 border-t border-line/70" />}
                  {item.href && !item.disabled ? (
                    <Link
                      href={item.href}
                      role="menuitem"
                      onClick={() => setIsOpen(false)}
                      title={item.disabledReason}
                      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-medium transition-colors ${variantClass} ${item.className ?? ""}`}
                    >
                      {content}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      role="menuitem"
                      disabled={item.disabled}
                      title={item.disabledReason}
                      onClick={() => handleItemClick(item)}
                      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-medium transition-colors ${variantClass} ${disabledClass} ${item.className ?? ""}`}
                    >
                      {content}
                    </button>
                  )}
                </React.Fragment>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
}
