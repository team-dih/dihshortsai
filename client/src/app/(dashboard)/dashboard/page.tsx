import { ContinuePanel } from "@/components/dashboard/overview/continue-panel";
import { OverviewHeader } from "@/components/dashboard/overview/overview-header";
import { RecentProjects } from "@/components/dashboard/overview/recent-projects";
import { StartNew } from "@/components/dashboard/overview/start-new";

export default function OverviewPage() {
  return (
    <div className="flex flex-col gap-12">
      <OverviewHeader />
      <ContinuePanel />
      <StartNew />
      <RecentProjects />
    </div>
  );
}
