import { ColorSchemeSetting, ThemeSetting } from "@/components/dashboard/appearance-settings";
import { DeleteEverything, DeleteProjects, DeleteUploads, StorageUsage } from "@/components/dashboard/storage-settings";
import { PageHeading, SectionHeading } from "@/components/dashboard/page-heading";
import { Card } from "@/components/ui/card";

function Row({ id, title, description, children }: { id?: string; title: string; description: string; children?: React.ReactNode }) {
  return (
    <div className="grid gap-3 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-6 sm:px-6">
      <div className="min-w-0 space-y-0.5">
        <p id={id} className="text-sm font-medium">{title}</p>
        <p className="max-w-xl text-[13px] text-pretty text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  );
}

export default function SettingsPage() {
  return (
    <>
      <PageHeading title="Settings" description="How this workspace looks and where it keeps your work." />

      <section aria-labelledby="appearance" className="space-y-3">
        <SectionHeading id="appearance" title="Appearance" />
        <Card framed className="divide-y overflow-hidden">
          <Row id="color-scheme-label" title="Color scheme" description="Neutral greys with blue for focus and progress, or plain grayscale with no colour at all.">
            <ColorSchemeSetting />
          </Row>
          <Row id="theme-label" title="Theme" description="Light, dark, or follow your device setting.">
            <ThemeSetting />
          </Row>
        </Card>
      </section>

      <section aria-labelledby="storage" className="space-y-3">
        <SectionHeading id="storage" title="Storage" />
        <Card framed className="divide-y overflow-hidden">
          <Row title="Space used" description="Projects and files are saved in this browser only. They don't sync to other devices.">
            <StorageUsage />
          </Row>
          <Row title="Uploads and generated files" description="Backgrounds, pictures and music you uploaded, plus generated voiceovers. Projects are kept.">
            <DeleteUploads />
          </Row>
          <Row title="Projects" description="Every project saved in this browser.">
            <DeleteProjects />
          </Row>
          <Row title="All site data" description="Projects, uploads, generated files and cached models. Starts this browser fresh.">
            <DeleteEverything />
          </Row>
        </Card>
      </section>
    </>
  );
}
