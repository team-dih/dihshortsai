"use client";

import { Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { requirePlan, usePricingDialog } from "@/components/pricing-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogDescription, DialogFooter, DialogHeader, DialogPanel, DialogPopup, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toastManager } from "@/components/ui/toast";
import {
  maxIdeaCharacters, scriptCredits, scriptLengths, scriptTemplates, scriptTones,
  type GeneratedScripts, type ScriptLength, type ScriptRequest, type ScriptTemplate, type ScriptTone,
} from "@/lib/ai-script";
import { isSubscribed, useBilling, type BillingState } from "@/lib/billing/client";
import { authFetch } from "@/lib/supabase-auth";
import { Segments } from "./segments";

/** On a plan, but without enough credits left. The server checks this too. */
function outOfCredits(billing: BillingState) {
  if (billing.status !== "ready" || !isSubscribed(billing)) return false;
  return billing.balance.planCredits + billing.balance.topupCredits < scriptCredits;
}

/** The "Generate with AI" button and its dialog, for every template with a script. */
export function GenerateScriptDialog<T extends ScriptTemplate>({ template, hasContent, contactName, onGenerated }: {
  template: T;
  /** Whether there is a script to replace. */
  hasContent: boolean;
  contactName?: string;
  /** Puts the script in the project and returns how to undo that. */
  onGenerated: (script: GeneratedScripts[T]) => () => void;
}) {
  const { name, subject, placeholder, lengths } = scriptTemplates[template];
  const { state: billing, refresh } = useBilling();
  const [open, setOpen] = useState(false);
  const [idea, setIdea] = useState("");
  const [tone, setTone] = useState<ScriptTone>("any");
  const [length, setLength] = useState<ScriptLength>("medium");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);
  const needsCredits = outOfCredits(billing);

  function changeOpen(next: boolean) {
    if (!next) pending.current?.abort();
    setError("");
    setOpen(next);
  }

  async function generate(event: FormEvent) {
    event.preventDefault();
    if (generating || needsCredits) return;
    const controller = pending.current = new AbortController();
    setGenerating(true);
    setError("");
    try {
      if (!await requirePlan()) {
        // The pricing popup takes over; the idea is kept for when this opens again.
        if (usePricingDialog.getState().open) setOpen(false);
        return;
      }
      if (controller.signal.aborted) return;
      const response = await authFetch("/api/script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ template, idea, tone, length, contactName } satisfies ScriptRequest),
        signal: controller.signal,
      });
      const body = await response.json().catch(() => ({})) as { script?: GeneratedScripts[T]; error?: string };
      if (controller.signal.aborted) return;
      if (!response.ok || !body.script) throw new Error(body.error ?? "Couldn’t generate a script. Try again.");
      const undo = onGenerated(body.script);
      setOpen(false);
      const toast: string = toastManager.add({
        type: "success",
        title: "Script ready",
        description: hasContent ? `Your previous ${subject} can be restored.` : "Edit anything you like.",
        timeout: 12_000,
        actionProps: { children: "Undo", onClick: () => { undo(); toastManager.close(toast); } },
      });
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Couldn’t generate a script. Try again.");
    } finally {
      setGenerating(false);
      void refresh();
    }
  }

  return <Dialog open={open} onOpenChange={changeOpen}>
    <DialogTrigger render={<Button size="sm" variant="outline" />}><Sparkles aria-hidden="true" /> Generate with AI</DialogTrigger>
    <DialogPopup>
      <form onSubmit={generate} className="flex min-h-0 flex-col">
        <DialogHeader>
          <DialogTitle>Generate with AI</DialogTitle>
          <DialogDescription>
            {`Describe your ${name} video, or leave it empty for a premise that tends to go viral.`}
            {hasContent && ` This replaces the current ${subject}.`}
          </DialogDescription>
        </DialogHeader>
        <DialogPanel className="grid gap-5">
          <div className="grid gap-2">
            <div className="flex items-baseline justify-between gap-3">
              <Label htmlFor="script-idea">Your idea</Label>
              <span className="text-xs text-muted-foreground tabular-nums">{idea.length}/{maxIdeaCharacters}</span>
            </div>
            <Textarea id="script-idea" rows={3} maxLength={maxIdeaCharacters} placeholder={placeholder} value={idea}
              disabled={generating} onChange={event => setIdea(event.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="script-tone">Tone</Label>
            <Select items={scriptTones} value={tone} disabled={generating} onValueChange={value => { if (value) setTone(value); }}>
              <SelectTrigger id="script-tone" className="w-full"><SelectValue /></SelectTrigger>
              <SelectPopup>{scriptTones.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectPopup>
            </Select>
          </div>
          <Segments label="Length" value={length} disabled={generating} onChange={setLength}
            options={scriptLengths.map(option => [option, lengths[option]] as const)} />
          {error && <p role="alert" className="text-sm text-destructive-foreground">{error}</p>}
        </DialogPanel>
        <DialogFooter className="sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">{needsCredits ? `You need ${scriptCredits} credits to generate a script.` : `Uses ${scriptCredits} credits.`}</p>
          {needsCredits
            ? <Button render={<Link href="/billing" />}>Get credits</Button>
            : <Button type="submit" loading={generating}><Sparkles aria-hidden="true" /> Generate</Button>}
        </DialogFooter>
      </form>
    </DialogPopup>
  </Dialog>;
}
