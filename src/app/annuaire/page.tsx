import DirectoryView from "@/components/annuaire/DirectoryView";

export const metadata = {
  title: "Annuaire du personnel | GML",
  description: "Annuaire officiel des collaborateurs et organigramme des pôles GML Group.",
};

export default function Page() {
  return <DirectoryView />;
}
