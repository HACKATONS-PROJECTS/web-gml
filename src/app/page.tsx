import HomeWelcome from "@/components/home/HomeWelcome";
import HomeToRead from "@/components/home/HomeToRead";
import HomeAgenda from "@/components/home/HomeAgenda";
import HomeMissions from "@/components/home/HomeMissions";
import HomeDiscussions from "@/components/home/HomeDiscussions";
import HomeShortcuts from "@/components/home/HomeShortcuts";
import HomeTasks from "@/components/home/HomeTasks";

// Tableau de bord : ce qui compte aujourd'hui pour la personne connectée, sans saisie manuelle dédiée.
export default function Home() {
  return (
    <div className="space-y-6 pb-12">
      <HomeWelcome />
      <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">

      <HomeTasks />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <HomeToRead />
        </div>
        <div className="lg:col-span-5">
          <HomeAgenda />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <HomeMissions />
        </div>
        <div className="lg:col-span-5">
          <HomeDiscussions />
        </div>
      </div>

        <HomeShortcuts />
      </div>
    </div>
  );
}
