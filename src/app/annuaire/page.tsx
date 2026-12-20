import DirectoryView from "@/components/annuaire/DirectoryView";

export const metadata = {
  title: "Annuaire du personnel | Dokoti",
  description: "Annuaire officiel des collaborateurs et organigramme des pôles Dokoti Group.",
};

export default function Page() {
  return <DirectoryView />;
}
