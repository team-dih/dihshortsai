import { PageHeading } from "@/components/dashboard/page-heading";
import { ConnectionsPanel } from "@/components/social/connections-panel";

export default function ConnectionsPage() {
  return (
    <>
      <PageHeading title="Connections"
        description="Connect your accounts once. When a video finishes rendering, post it to all of them in one step." />
      <section aria-label="Accounts" className="space-y-3">
        <ConnectionsPanel />
        <p className="max-w-xl text-[13px] text-pretty text-muted-foreground">
          Sign-ins stay encrypted in this browser and are only used to post videos you choose to share. Disconnecting removes the app’s access.
        </p>
      </section>
    </>
  );
}
