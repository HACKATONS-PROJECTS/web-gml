import { Suspense } from "react";
import { tr } from "@/lib/i18n-core";
import DiscussionClientPage from "./DiscussionClientPage";

// Les conversations (UUID) ne sont connues qu'à la demande : l'identifiant est lu sous Suspense,
// ce qui laisse le reste de la page (en-tête, barre latérale) prérendu.
async function Discussion({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DiscussionClientPage id={id} />;
}

export default function DiscussionDetailPage({ params }: PageProps<"/discussions/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center text-sm text-soft">{tr("chat.loadingConversation")}</div>
      }
    >
      <Discussion params={params} />
    </Suspense>
  );
}
