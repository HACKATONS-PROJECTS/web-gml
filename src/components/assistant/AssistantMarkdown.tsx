"use client";
import { Fragment, type ReactNode } from "react";
import Link from "next/link";

/**
 * Affichage des réponses de dokotIA : un sous-ensemble volontairement réduit de Markdown
 * (paragraphes, titres, listes, gras, italique, code, liens).
 * Sûr par construction : tout est rendu comme texte React (aucun HTML interprété),
 * les adresses écrites en clair ne deviennent jamais des liens, et seuls les liens
 * internes (« /page ») sont cliquables — le serveur les a déjà filtrés selon les droits.
 */
const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\)|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g;
const LINK = /^\[([^\]]+)\]\(([^)\s]+)\)$/;

const isInternal = (href: string) => href.startsWith("/") && !href.startsWith("//");

function inline(text: string, onNavigate?: () => void): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    if (!part) return null;
    const link = LINK.exec(part);
    if (link) {
      const [, label, href] = link;
      return isInternal(href) ? (
        <Link key={i} href={href} onClick={onNavigate} className="font-semibold text-accent-dark underline decoration-accent/40 underline-offset-2 hover:decoration-accent">
          {label}
        </Link>
      ) : (
        <Fragment key={i}>{label}</Fragment>
      );
    }
    if (part.startsWith("**")) return <strong key={i} className="font-semibold">{part.slice(2, -2)}</strong>;
    if (part.startsWith("`")) return <code key={i} className="rounded bg-paper px-1 py-0.5 text-[0.9em]">{part.slice(1, -1)}</code>;
    if ((part.startsWith("*") || part.startsWith("_")) && part.length > 2) return <em key={i}>{part.slice(1, -1)}</em>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

type Block =
  | { kind: "p"; lines: string[] }
  | { kind: "h"; text: string }
  | { kind: "ul"; items: string[]; start: number }
  | { kind: "ol"; items: string[]; start: number };

function parse(source: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of source.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trim();
    const last = blocks[blocks.length - 1];
    if (!line) {
      blocks.push({ kind: "p", lines: [] }); // séparateur, ignoré au rendu s'il reste vide
      continue;
    }
    const heading = /^#{1,6}\s+(.*)$/.exec(line);
    const bullet = /^[-*•]\s+(.*)$/.exec(line);
    const numbered = /^(\d+)[.)]\s+(.*)$/.exec(line);
    if (heading) blocks.push({ kind: "h", text: heading[1] });
    else if (bullet) {
      if (last?.kind === "ul") last.items.push(bullet[1]);
      else blocks.push({ kind: "ul", items: [bullet[1]], start: 1 });
    } else if (numbered) {
      if (last?.kind === "ol") last.items.push(numbered[2]);
      else blocks.push({ kind: "ol", items: [numbered[2]], start: Number(numbered[1]) });
    } else if (last?.kind === "p" && last.lines.length) last.lines.push(line);
    else blocks.push({ kind: "p", lines: [line] });
  }
  return blocks;
}

export default function AssistantMarkdown({ text, onNavigate }: { text: string; onNavigate?: () => void }) {
  return (
    <div className="space-y-2">
      {parse(text).map((block, i) => {
        if (block.kind === "h") return <p key={i} className="font-semibold text-ink">{inline(block.text, onNavigate)}</p>;
        if (block.kind === "ul")
          return (
            <ul key={i} className="list-disc space-y-1 pl-5 marker:text-soft">
              {block.items.map((item, j) => <li key={j}>{inline(item, onNavigate)}</li>)}
            </ul>
          );
        if (block.kind === "ol")
          return (
            <ol key={i} start={block.start} className="list-decimal space-y-1 pl-5 marker:font-semibold marker:text-soft">
              {block.items.map((item, j) => <li key={j}>{inline(item, onNavigate)}</li>)}
            </ol>
          );
        if (!block.lines.length) return null;
        return (
          <p key={i}>
            {block.lines.map((line, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                {inline(line, onNavigate)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
