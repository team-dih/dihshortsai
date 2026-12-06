import { OverviewHero } from "@/components/dashboard/overview/hero";
import { HowItWorks } from "@/components/dashboard/overview/how-it-works";
import { ComingSoon, Playbook } from "@/components/dashboard/overview/playbook";
import { RecentProjects } from "@/components/dashboard/overview/recent-projects";
import { StudioWidgets } from "@/components/dashboard/overview/studio-widgets";

export default function OverviewPage() {
  return (
    <div className="flex flex-col gap-16 md:gap-20">
      <OverviewHero />
      <StudioWidgets />
      <HowItWorks />
      <RecentProjects />
      <Playbook />
      <ComingSoon />
    </div>
  );
}
