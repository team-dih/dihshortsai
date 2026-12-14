"use client";

import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

import type { SidebarSection } from "@/components/app-sidebar";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

/** Query flag that opens a project in guided mode. New projects start with it. */
export const QUICKSTART_PARAM = "quickstart";

function useQuickstartSteps(sections: readonly SidebarSection[], activeItem: string) {
  const steps = sections.flatMap(section => section.items);
  const index = Math.max(0, steps.findIndex(step => step.id === activeItem));
  return { steps, index };
}

/** Whether the editor is in guided mode, and a way to leave it. */
function useQuickstart() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  return {
    active: params.get(QUICKSTART_PARAM) === "1",
    exit: () => router.replace(pathname, { scroll: false }),
  };
}

type QuickstartProps = {
  sections: readonly SidebarSection[];
  activeItem: string;
  onSelect: (id: string) => void;
};

/** Step counter and progress shown above the active panel while guided. */
export function QuickstartHeader(props: QuickstartProps) {
  const { active, exit } = useQuickstart();
  return active ? <GuideHeader {...props} onExit={exit} /> : null;
}

function GuideHeader({ sections, activeItem, onSelect, onExit }: QuickstartProps & { onExit: () => void }) {
  const { steps, index } = useQuickstartSteps(sections, activeItem);

  // Guided mode always begins at the first step, whichever tab the editor would open on.
  const started = useRef(false);
  useEffect(() => {
    if (started.current || steps.length === 0) return;
    started.current = true;
    if (activeItem !== steps[0].id) onSelect(steps[0].id);
  }, [steps, activeItem, onSelect]);

  if (steps.length === 0) return null;
  return (
    <div className="grid gap-2.5 rounded-xl border bg-card px-4 py-3">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-medium">
          Quickstart <span className="text-muted-foreground">· Step {index + 1} of {steps.length}</span>
        </span>
        <button type="button" onClick={onExit} className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
          Skip to full editor
        </button>
      </div>
      <Progress value={((index + 1) / steps.length) * 100} aria-label={`Quickstart progress: step ${index + 1} of ${steps.length}`} />
    </div>
  );
}

/** Back / Next controls under the active panel while guided. */
export function QuickstartFooter(props: QuickstartProps) {
  const { active, exit } = useQuickstart();
  return active ? <GuideFooter {...props} onExit={exit} /> : null;
}

function GuideFooter({ sections, activeItem, onSelect, onExit }: QuickstartProps & { onExit: () => void }) {
  const { steps, index } = useQuickstartSteps(sections, activeItem);
  if (steps.length === 0) return null;
  const previous = steps[index - 1];
  const next = steps[index + 1];

  function go(id: string) {
    onSelect(id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="flex items-center justify-between gap-3 border-t pt-5">
      {previous ? (
        <Button variant="ghost" onClick={() => go(previous.id)}>
          <ArrowLeft aria-hidden="true" /> {previous.label}
        </Button>
      ) : <span />}
      {next ? (
        <Button onClick={() => go(next.id)}>
          Next: {next.label} <ArrowRight aria-hidden="true" />
        </Button>
      ) : (
        <Button onClick={onExit}>
          <Check aria-hidden="true" /> Finish setup
        </Button>
      )}
    </div>
  );
}
