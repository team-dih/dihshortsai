import { Suspense } from "react";
import { notFound } from "next/navigation";
import { tools } from "@/components/tools/catalog";
import { MediaTool, VoiceStudio } from "@/components/tools/workspace";

// Prerender every tool so its URL (and the sidebar's usePathname) is known at build time.
export function generateStaticParams() {
  return tools.map(([tool]) => ({ tool }));
}

export default function ToolPage({ params }: PageProps<"/tools/[tool]">) {
  // Reading params inside Suspense lets client navigation show the shell instantly.
  return <Suspense><Tool params={params} /></Suspense>;
}

async function Tool({ params }: Pick<PageProps<"/tools/[tool]">, "params">) {
  const { tool } = await params;
  const entry = tools.find(([slug]) => slug === tool);
  if (!entry) notFound();
  const [slug, title, Icon, description] = entry;
  return <div className="mx-auto grid w-full max-w-4xl gap-7">
    <header className="space-y-2">
      <div className="flex items-center gap-2 text-sm text-muted-foreground"><Icon size={16} /> Tools</div>
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="text-sm text-muted-foreground">{description}</p>
    </header>
    {slug === "voice-studio" ? <VoiceStudio /> : <MediaTool key={slug} tool={slug} />}
  </div>;
}
