import { tr } from "@/lib/i18n-core";
import { Hammer } from "lucide-react";
import ImageSlot from "./ImageSlot";
import PageHeader from "./PageHeader";

export default function Stub({ kicker, title, text }: { kicker: string; title: string; text: string }) {
  return (
    <div className="space-y-6">
      <PageHeader kicker={kicker} title={title} />
      <div className="mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8 space-y-6">
        <ImageSlot slot="banner" className="max-w-4xl shadow-[0_18px_40px_-18px_rgba(1,22,39,0.6)]" />
        <div className="card max-w-2xl">
          <div className="kicker"><Hammer size={14} /> {tr("stub.todo")}</div>
          <p className="mt-2 leading-relaxed text-soft">{text}</p>
        </div>
      </div>
    </div>
  );
}
