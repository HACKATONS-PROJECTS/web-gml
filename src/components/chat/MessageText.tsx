"use client";
import { tr } from "@/lib/i18n-core";
// Texte d'un message : les messages longs sont repliés, avec « Voir plus » / « Voir moins ».
import { useState } from "react";

const MAX_CHARS = 500;
const MAX_LINES = 8;

export function isLongMessage(text: string) {
  return text.length > MAX_CHARS || text.split("\n").length > MAX_LINES;
}

export default function MessageText({ text, isMe, className = "" }: { text: string; isMe: boolean; className?: string }) {
  const [expanded, setExpanded] = useState(false);
  const long = isLongMessage(text);

  return (
    <div className={className}>
      <p
        className="whitespace-pre-wrap break-words text-[15px] leading-relaxed"
        style={long && !expanded ? { display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 6, overflow: "hidden" } : undefined}
      >
        {text}
      </p>
      {long && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setExpanded((v) => !v);
          }}
          aria-expanded={expanded}
          className={`mt-1 text-sm font-semibold underline-offset-2 hover:underline ${isMe ? "text-white" : "text-ink"}`}
        >
          {expanded ? tr("chat.seeLess") : tr("chat.seeMore")}
        </button>
      )}
    </div>
  );
}
