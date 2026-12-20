"use client";
import { tr } from "@/lib/i18n-core";
import { useEffect, useState, useId } from "react";
import { createPortal } from "react-dom";
import {
  ChevronLeft, ChevronRight, Download, File, FileSpreadsheet,
  FileText, Film, Music, Play, X, ExternalLink
} from "lucide-react";
import type { PublicationAttachment } from "@/lib/api/social";

// Helper pour déterminer la catégorie d'un fichier joint
export function getFileTypeCategory(file: PublicationAttachment): "image" | "video" | "audio" | "document" {
  if (file.type_fichier === "image" || /\.(jpg|jpeg|png|webp|gif|svg|avif|bmp)$/i.test(file.nom_original)) {
    return "image";
  }
  if (file.type_fichier === "video" || /\.(mp4|webm|ogg|mov|m4v|avi|mkv)$/i.test(file.nom_original)) {
    return "video";
  }
  if (file.type_fichier === "audio" || /\.(mp3|wav|ogg|aac|m4a|flac)$/i.test(file.nom_original)) {
    return "audio";
  }
  return "document";
}

function getDocumentTheme(filename: string) {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "pdf") {
    return {
      bg: "bg-red-50 text-red-700 border-red-200",
      badge: "bg-red-100 text-red-800",
      icon: FileText,
      label: "PDF",
    };
  }
  if (["xls", "xlsx", "csv"].includes(ext)) {
    return {
      bg: "bg-emerald-50 text-emerald-700 border-emerald-200",
      badge: "bg-emerald-100 text-emerald-800",
      icon: FileSpreadsheet,
      label: tr("news.media.excel"),
    };
  }
  if (["doc", "docx"].includes(ext)) {
    return {
      bg: "bg-blue-50 text-blue-700 border-blue-200",
      badge: "bg-blue-100 text-blue-800",
      icon: FileText,
      label: tr("news.media.word"),
    };
  }
  if (["ppt", "pptx"].includes(ext)) {
    return {
      bg: "bg-amber-50 text-amber-700 border-amber-200",
      badge: "bg-amber-100 text-amber-800",
      icon: FileText,
      label: tr("news.media.presentation"),
    };
  }
  if (["zip", "rar", "7z", "tar", "gz"].includes(ext)) {
    return {
      bg: "bg-purple-50 text-purple-700 border-purple-200",
      badge: "bg-purple-100 text-purple-800",
      icon: File,
      label: tr("labels.fileTypes.archive"),
    };
  }
  return {
    bg: "bg-stone-50 text-stone-700 border-stone-200",
    badge: "bg-stone-100 text-stone-800",
    icon: File,
    label: ext.toUpperCase() || tr("labels.fileTypes.autre"),
  };
}

interface MediaGalleryProps {
  attachments: PublicationAttachment[];
  compact?: boolean; // Pour utilisation dans le flux / cards
}

export default function MediaGallery({ attachments, compact = false }: MediaGalleryProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  if (!attachments || attachments.length === 0) return null;

  const visualMedia = attachments.filter((f) => {
    const cat = getFileTypeCategory(f);
    return cat === "image" || cat === "video";
  });

  const audioFiles = attachments.filter((f) => getFileTypeCategory(f) === "audio");
  const documents = attachments.filter((f) => getFileTypeCategory(f) === "document");

  return (
    <div className="mt-3.5 space-y-3">
      {/* ── 1. Mosaïque Réseau Social pour Photos et Vidéos ── */}
      {visualMedia.length > 0 && (
        <VisualMosaic
          media={visualMedia}
          compact={compact}
          onOpenMedia={(idx) => setLightboxIndex(idx)}
        />
      )}

      {/* ── 2. Pistes Audio (si présentes) ── */}
      {audioFiles.length > 0 && (
        <div className="space-y-2">
          {audioFiles.map((audio) => (
            <div
              key={audio.id_piece}
              className="flex flex-col gap-2 rounded-xl border border-line bg-paper p-3 text-sm"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-medium text-ink truncate">
                  <Music size={16} className="text-accent shrink-0" />
                  <span className="truncate">{audio.nom_original}</span>
                </div>
                <span className="text-xs text-soft shrink-0">{audio.taille_lisible}</span>
              </div>
              {audio.url_fichier && (
                <audio controls preload="metadata" className="w-full h-8 mt-1" src={audio.url_fichier} />
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── 3. Pièces jointes & Documents (PDF, Word, Excel, etc.) ── */}
      {documents.length > 0 && (
        <div className="grid gap-2 sm:grid-cols-2">
          {documents.map((doc) => {
            const theme = getDocumentTheme(doc.nom_original);
            const Icon = theme.icon;
            const content = (
              <>
                <div className="flex min-w-0 items-center gap-3">
                  <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-white shadow-xs">
                    <Icon size={20} className="shrink-0" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink group-hover:text-accent-dark text-[14px]">
                      {doc.nom_original}
                    </p>
                    <div className="flex items-center gap-2 text-xs opacity-75 mt-0.5">
                      <span className={`px-1.5 py-0.5 rounded font-medium text-[11px] ${theme.badge}`}>
                        {theme.label}
                      </span>
                      <span>{doc.taille_lisible}</span>
                    </div>
                  </div>
                </div>
                <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/80 text-soft group-hover:bg-white group-hover:text-ink transition-colors">
                  <Download size={16} />
                </div>
              </>
            );

            if (compact) {
              return (
                <div
                  key={doc.id_piece}
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (doc.url_fichier) window.open(doc.url_fichier, "_blank");
                  }}
                  className={`group flex items-center justify-between gap-3 rounded-xl border p-2.5 transition-all hover:shadow-sm cursor-pointer ${theme.bg}`}
                >
                  {content}
                </div>
              );
            }

            return (
              <a
                key={doc.id_piece}
                href={doc.url_fichier ?? undefined}
                target="_blank"
                rel="noreferrer"
                download={doc.nom_original}
                onClick={(e) => e.stopPropagation()}
                className={`group flex items-center justify-between gap-3 rounded-xl border p-3 transition-all hover:shadow-sm ${theme.bg}`}
              >
                {content}
              </a>
            );
          })}
        </div>
      )}

      {/* ── 4. Visionneuse Lightbox Plein Écran (Instagram / Facebook Style) ── */}
      {lightboxIndex !== null && (
        <SocialLightbox
          items={visualMedia}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </div>
  );
}

// ============================================================
// MOSAÏQUE RÉSEAU SOCIAL (1, 2, 3, 4, 5+ éléments)
// ============================================================
function VisualMosaic({
  media,
  compact,
  onOpenMedia,
}: {
  media: PublicationAttachment[];
  compact: boolean;
  onOpenMedia: (index: number) => void;
}) {
  const count = media.length;

  // 1 SEUL MÉDIA : Pleine largeur optimisée
  if (count === 1) {
    const item = media[0];
    const isVid = getFileTypeCategory(item) === "video";
    return (
      <div
        className="relative overflow-hidden rounded-xl border border-line bg-stone-900 group cursor-pointer max-h-[460px] flex items-center justify-center"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onOpenMedia(0);
        }}
      >
        {isVid ? (
          <div className="relative w-full aspect-video flex items-center justify-center bg-black">
            <video
              src={item.url_fichier ?? undefined}
              preload="metadata"
              className="size-full object-contain"
              playsInline
            />
            <div className="absolute inset-0 grid place-items-center bg-black/30 group-hover:bg-black/40 transition-colors">
              <span className="grid size-14 place-items-center rounded-full bg-white/90 text-ink shadow-lg transition-transform group-hover:scale-110">
                <Play size={24} className="ml-1 fill-current" />
              </span>
            </div>
          </div>
        ) : (
          item.url_fichier && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.url_fichier}
              alt={item.nom_original}
              className="w-full h-auto max-h-[460px] object-cover transition-transform duration-300 group-hover:scale-[1.01]"
              loading="lazy"
            />
          )
        )}
      </div>
    );
  }

  // 2 MÉDIAS : 2 colonnes égales (50% / 50%)
  if (count === 2) {
    return (
      <div className={`grid grid-cols-2 gap-1.5 rounded-xl overflow-hidden ${compact ? "aspect-[16/9]" : "aspect-[16/10] sm:aspect-[2/1]"}`}>
        {media.map((item, idx) => (
          <Tile
            key={item.id_piece}
            item={item}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onOpenMedia(idx);
            }}
          />
        ))}
      </div>
    );
  }

  // 3 MÉDIAS : Mosaïque Facebook (1 grand média à gauche, 2 verticaux à droite)
  if (count === 3) {
    return (
      <div className={`grid grid-cols-3 gap-1.5 rounded-xl overflow-hidden ${compact ? "aspect-[16/10]" : "aspect-[16/9]"}`}>
        <div className="col-span-2 h-full">
          <Tile
            item={media[0]}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onOpenMedia(0);
            }}
          />
        </div>
        <div className="col-span-1 grid grid-rows-2 gap-1.5 h-full">
          <Tile
            item={media[1]}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onOpenMedia(1);
            }}
          />
          <Tile
            item={media[2]}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onOpenMedia(2);
            }}
          />
        </div>
      </div>
    );
  }

  // 4 MÉDIAS : Grille 2x2 harmonieuse
  if (count === 4) {
    return (
      <div className={`grid grid-cols-2 gap-1.5 rounded-xl overflow-hidden ${compact ? "aspect-square sm:aspect-[16/10]" : "aspect-[16/10]"}`}>
        {media.map((item, idx) => (
          <Tile
            key={item.id_piece}
            item={item}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onOpenMedia(idx);
            }}
          />
        ))}
      </div>
    );
  }

  // 5 MÉDIAS OU PLUS : Mosaïque 4 tuiles avec badge "+N" sur la 4ème
  const remaining = count - 4;
  return (
    <div className={`grid grid-cols-2 gap-1.5 rounded-xl overflow-hidden ${compact ? "aspect-square sm:aspect-[16/10]" : "aspect-[16/10]"}`}>
      <Tile item={media[0]} onClick={(e) => { e.preventDefault(); e.stopPropagation(); onOpenMedia(0); }} />
      <Tile item={media[1]} onClick={(e) => { e.preventDefault(); e.stopPropagation(); onOpenMedia(1); }} />
      <Tile item={media[2]} onClick={(e) => { e.preventDefault(); e.stopPropagation(); onOpenMedia(2); }} />
      <Tile
        item={media[3]}
        overlayBadge={`+${remaining + 1}`}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onOpenMedia(3);
        }}
      />
    </div>
  );
}

function Tile({
  item,
  overlayBadge,
  onClick,
}: {
  item: PublicationAttachment;
  overlayBadge?: string;
  onClick: (e: React.MouseEvent) => void;
}) {
  const isVid = getFileTypeCategory(item) === "video";

  return (
    <div
      onClick={onClick}
      className="group relative h-full w-full overflow-hidden bg-stone-900 cursor-pointer select-none"
    >
      {isVid ? (
        <div className="relative size-full flex items-center justify-center bg-black">
          <video src={item.url_fichier ?? undefined} preload="metadata" className="size-full object-cover" />
          <div className="absolute inset-0 grid place-items-center bg-black/25 group-hover:bg-black/35 transition-colors">
            <span className="grid size-10 place-items-center rounded-full bg-white/90 text-ink shadow-md transition-transform group-hover:scale-110">
              <Play size={18} className="ml-0.5 fill-current" />
            </span>
          </div>
        </div>
      ) : (
        item.url_fichier && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.url_fichier}
            alt={item.nom_original}
            className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />
        )
      )}

      {/* Badge supplémentaire si +N photos */}
      {overlayBadge && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] text-white flex items-center justify-center font-display font-bold text-2xl sm:text-3xl tracking-tight transition-colors group-hover:bg-black/70">
          {overlayBadge}
        </div>
      )}
    </div>
  );
}

// ============================================================
// VISIONNEUSE LIGHTBOX PLEIN ÉCRAN
// ============================================================
function SocialLightbox({
  items,
  initialIndex,
  onClose,
}: {
  items: PublicationAttachment[];
  initialIndex: number;
  onClose: () => void;
}) {
  const [current, setCurrent] = useState(initialIndex);
  const active = items[current];

  // Gestion des touches clavier (Échap, Flèches)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") setCurrent((c) => (c > 0 ? c - 1 : items.length - 1));
      if (e.key === "ArrowRight") setCurrent((c) => (c < items.length - 1 ? c + 1 : 0));
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [items.length, onClose]);

  // Montage côté client et blocage du défilement d'arrière-plan
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  if (!active || !mounted || typeof document === "undefined") return null;
  const isVid = getFileTypeCategory(active) === "video";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[99999] flex flex-col justify-between bg-black/92 backdrop-blur-md text-white select-none animate-in fade-in duration-200"
      onClick={onClose}
    >
      {/* ── Barre supérieure : Compteur, Titre & Actions ── */}
      <div
        className="flex items-center justify-between p-4 sm:px-6 z-10 bg-gradient-to-b from-black/80 to-transparent"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-white/90 font-mono tracking-wider">
            {current + 1} / {items.length}
          </span>
          <span className="hidden sm:inline-block text-xs text-white/60 truncate max-w-sm">
            {active.nom_original}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {active.url_fichier && (
            <a
              href={active.url_fichier}
              download={active.nom_original}
              target="_blank"
              rel="noreferrer"
              className="grid size-10 place-items-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
              title={tr("news.media.downloadOriginal")}
            >
              <Download size={18} />
            </a>
          )}
          <button
            type="button"
            onClick={onClose}
            className="grid size-10 place-items-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
            title={tr("news.media.closeEsc")}
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {/* ── Zone centrale : Affichage du Média + Boutons Précédent / Suivant ── */}
      <div
        className="relative flex flex-1 items-center justify-center p-2 sm:p-6 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {items.length > 1 && (
          <button
            type="button"
            onClick={() => setCurrent((c) => (c > 0 ? c - 1 : items.length - 1))}
            className="absolute left-3 sm:left-6 z-10 grid size-12 place-items-center rounded-full bg-black/50 hover:bg-black/80 text-white border border-white/10 transition-all hover:scale-105"
            aria-label={tr("common.previous")}
          >
            <ChevronLeft size={28} />
          </button>
        )}

        <div className="flex max-h-[80vh] max-w-[92vw] items-center justify-center">
          {isVid ? (
            <video
              key={active.id_piece}
              src={active.url_fichier ?? undefined}
              controls
              autoPlay
              playsInline
              className="max-h-[80vh] max-w-[92vw] rounded-lg shadow-2xl"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={active.id_piece}
              src={active.url_fichier ?? ""}
              alt={active.nom_original}
              className="max-h-[80vh] max-w-[92vw] object-contain rounded-lg shadow-2xl transition-all"
            />
          )}
        </div>

        {items.length > 1 && (
          <button
            type="button"
            onClick={() => setCurrent((c) => (c < items.length - 1 ? c + 1 : 0))}
            className="absolute right-3 sm:right-6 z-10 grid size-12 place-items-center rounded-full bg-black/50 hover:bg-black/80 text-white border border-white/10 transition-all hover:scale-105"
            aria-label={tr("common.next")}
          >
            <ChevronRight size={28} />
          </button>
        )}
      </div>

      {/* ── Barre inférieure : Bandeau de miniatures si plusieurs médias ── */}
      <div
        className="p-3 sm:p-4 z-10 bg-gradient-to-t from-black/80 to-transparent flex flex-col items-center gap-2"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-xs text-white/70 truncate max-w-lg font-medium">
          {active.nom_original} <span className="opacity-60">({active.taille_lisible})</span>
        </p>

        {items.length > 1 && (
          <div className="flex gap-2 max-w-full overflow-x-auto py-1 px-2">
            {items.map((it, idx) => {
              const itIsVid = getFileTypeCategory(it) === "video";
              const isSelected = idx === current;
              return (
                <button
                  key={it.id_piece}
                  type="button"
                  onClick={() => setCurrent(idx)}
                  className={`relative size-12 shrink-0 rounded-lg overflow-hidden border-2 transition-all ${
                    isSelected ? "border-accent scale-105 ring-2 ring-accent/40" : "border-white/20 opacity-50 hover:opacity-80"
                  }`}
                >
                  {itIsVid ? (
                    <div className="size-full bg-stone-800 flex items-center justify-center text-white">
                      <Film size={16} />
                    </div>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={it.url_fichier ?? ""} alt="" className="size-full object-cover" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
