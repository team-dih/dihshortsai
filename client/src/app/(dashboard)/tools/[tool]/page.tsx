import { Suspense } from "react";
import { notFound } from "next/navigation";
import Loading from "@/app/(dashboard)/loading";
import { BackgroundRemover } from "@/components/tools/background-remover";
import { tools } from "@/components/tools/catalog";
import { MediaTool, VoiceStudio } from "@/components/tools/workspace";

// Prerender every tool so its URL (and the sidebar's usePathname) is known at build time.
export function generateStaticParams() {
  return tools.map(([tool]) => ({ tool }));
}

export default function ToolPage({ params }: PageProps<"/tools/[tool]">) {
  // Reading params inside Suspense lets client navigation show the shell instantly.
  return <Suspense fallback={<Loading />}><Tool params={params} /></Suspense>;
}

async function Tool({ params }: Pick<PageProps<"/tools/[tool]">, "params">) {
  const { tool } = await params;
  const entry = tools.find(([slug]) => slug === tool);
  if (!entry) notFound();
  const [slug, title, , description] = entry;
  const remover = slug === "remove-background";
  const [first, ...rest] = remover ? ["Remove image", "background"] : title.split(" ");
  return <div className="grid w-full gap-7">
    <header className="space-y-2">
      <h1 className="text-4xl font-medium tracking-tighter">{first} <span className="text-muted-foreground">{rest.join(" ").toLowerCase()}</span></h1>
      <p className="text-muted-foreground">
        {slug === "video-compressor" ? "No uploads, 100% private. 100% free. Unlimited usage." :
          remover ? "AI-powered background removal. 100% private, runs in your browser." :
          slug === "voice-studio" ? description : description + " No uploads, 100% private."}
      </p>
    </header>
    {slug === "voice-studio" ? <VoiceStudio /> : remover ? <BackgroundRemover /> : <MediaTool key={slug} tool={slug} />}
  </div>;
}
