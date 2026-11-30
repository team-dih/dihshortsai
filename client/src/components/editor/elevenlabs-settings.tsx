import { CalendarDays, ChevronRight, CircleCheck, ExternalLink, Eye, EyeOff, KeyRound, LoaderCircle, Mic, MoreHorizontal, RefreshCw, Wallet } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { connectElevenLabs, disconnectElevenLabs, refreshElevenLabsSubscription, useElevenLabs } from "@/lib/elevenlabs";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

export function ElevenLabsSettings() {
  const { connected, keySuffix, voices, subscription, refreshingSubscription, restoring } = useElevenLabs();
  const loadingSubscription = refreshingSubscription && !subscription;
  const credits = subscription?.credits;
  const resetDate = subscription?.resetAt ? new Date(subscription.resetAt) : undefined;
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [disconnectError, setDisconnectError] = useState("");
  const keyInput = useRef<HTMLInputElement>(null);
  const pending = useRef<AbortController>(null);
  useEffect(() => () => pending.current?.abort(), []);
  useEffect(() => {
    if (connected) void refreshElevenLabsSubscription(false);
  }, [connected, voices]);

  function setDialogOpen(next: boolean) {
    if (!next) {
      pending.current?.abort();
      pending.current = null;
      if (keyInput.current) keyInput.current.value = "";
      setVisible(false);
      setBusy(false);
      setError("");
    }
    setOpen(next);
  }

  async function connect(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const key = keyInput.current?.value.trim();
    if (!key) {
      setError("Enter your ElevenLabs API key.");
      keyInput.current?.focus();
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError("");
    try {
      await connectElevenLabs(key, controller.signal);
      if (!controller.signal.aborted) setDialogOpen(false);
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Could not connect to ElevenLabs.");
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        setBusy(false);
      }
    }
  }

  return (
    <>
      {connected ? (
        <Card size="sm" aria-label="ElevenLabs connection" className="gap-0 bg-background/40 py-2.5">
          <CardContent className="grid min-w-0 gap-2.5 px-3">
            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">ElevenLabs</p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  <span role="status" className="inline-flex items-center gap-1">
                    <CircleCheck aria-hidden="true" className="size-3.5 text-success" />
                    Connected
                  </span>
                  {keySuffix && (
                    <span aria-label={`Key ending in ${keySuffix}`} className="inline-flex items-center gap-1 font-mono">
                      <KeyRound aria-hidden="true" className="size-3" />
                      <span aria-hidden="true">****{keySuffix}</span>
                    </span>
                  )}
                </div>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button size="icon-sm" variant="ghost" aria-label="ElevenLabs options" />}>
                  <MoreHorizontal aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-36">
                  <DropdownMenuItem onClick={() => setDialogOpen(true)}>Replace key</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => {
                    setDisconnectError("");
                    void disconnectElevenLabs().catch(() => setDisconnectError("Could not disconnect ElevenLabs. Try again."));
                  }}>Disconnect</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              {loadingSubscription && <Skeleton aria-hidden="true" className="h-4 w-20" />}
              {subscription?.plan && <span className="inline-flex items-center gap-1 capitalize">
                <Wallet aria-hidden="true" className="size-3" /> {subscription.plan} plan
              </span>}
              <span className="inline-flex items-center gap-1">
                <Mic aria-hidden="true" className="size-3" /> {voices.length} {voices.length === 1 ? "voice" : "voices"} available
              </span>
            </div>
            {loadingSubscription && (
              <div role="status" aria-label="Loading ElevenLabs subscription" className="grid gap-2 border-t pt-2">
                <Skeleton aria-hidden="true" className="h-1.5 w-full" />
                <Skeleton aria-hidden="true" className="h-4 w-40" />
              </div>
            )}
            {!loadingSubscription && (credits || resetDate) && (
              <div className="grid gap-1.5 border-t pt-2 text-sm">
                {credits && (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">Subscription credits</span>
                      <Button size="icon-xs" variant="ghost" aria-label="Refresh subscription credits" title="Refresh subscription credits"
                        disabled={refreshingSubscription} onClick={() => void refreshElevenLabsSubscription()}>
                        <RefreshCw aria-hidden="true" className={refreshingSubscription ? "motion-safe:animate-spin" : undefined} />
                      </Button>
                    </div>
                    {credits.total > 0 && (
                      <div role="progressbar" aria-label="ElevenLabs credit usage" aria-valuemin={0} aria-valuemax={credits.total}
                        aria-valuenow={Math.min(credits.total, credits.used)}
                        aria-valuetext={`${credits.used.toLocaleString()} of ${credits.total.toLocaleString()} credits used`}
                        className="h-1.5 overflow-hidden rounded-full bg-foreground/15">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, credits.used / credits.total * 100)}%` }} />
                      </div>
                    )}
                    <span className="tabular-nums text-muted-foreground">
                      {Math.max(0, credits.total - credits.used).toLocaleString()} of {credits.total.toLocaleString()} subscription credits left
                    </span>
                  </>
                )}
                {resetDate && <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <CalendarDays aria-hidden="true" className="size-3" />
                  Resets <time dateTime={resetDate.toISOString()}>{resetDate.toLocaleDateString(undefined, { dateStyle: "medium" })}</time>
                </span>}
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="flex min-w-0 items-center justify-between gap-2">
          <p className="text-sm font-medium">ElevenLabs</p>
          {restoring && <Skeleton role="status" aria-label="Loading ElevenLabs connection" className="mr-auto h-3.5 w-16" />}
          <Button size="sm" variant="outline" disabled={restoring} onClick={() => setDialogOpen(true)}>Connect</Button>
        </div>
      )}
      {disconnectError && <p role="alert" className="text-sm text-destructive">{disconnectError}</p>}
      <Dialog open={open} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{connected ? "Replace ElevenLabs API key" : "Connect ElevenLabs"}</DialogTitle>
            <DialogDescription>An encrypted browser session keeps you connected when you reload. Disconnect removes the session.</DialogDescription>
          </DialogHeader>
          <ol className="grid list-decimal gap-1.5 pl-5 text-sm text-muted-foreground">
            <li>Create an ElevenLabs account and sign in.</li>
            <li>Open <strong className="inline-flex flex-wrap items-center gap-1">Developers <ChevronRight aria-hidden="true" className="size-3" /> API Keys</strong>.</li>
            <li>Create a restricted key with <strong>Voices Read</strong> and <strong>Text to Speech Access</strong>. Add <strong>User: Access</strong> if you want to see subscription credits.</li>
            <li>Copy the key and paste it below.</li>
          </ol>
          <a className={buttonVariants({ variant: "outline", size: "sm", className: "justify-self-start" })}
            href="https://elevenlabs.io/app/developers/api-keys" target="_blank" rel="noopener noreferrer">
            Open ElevenLabs <ExternalLink aria-hidden="true" />
          </a>
          <form className="grid gap-3" onSubmit={connect}>
            <div className="grid gap-1.5">
              <Label htmlFor="elevenlabs-key">ElevenLabs API key</Label>
              <div className="flex gap-1">
                <Input ref={keyInput} id="elevenlabs-key" type={visible ? "text" : "password"} autoComplete="off" spellCheck={false}
                  autoCapitalize="none" aria-invalid={!!error} aria-describedby={error ? "elevenlabs-key-error" : undefined}
                  onChange={() => setError("")} disabled={busy} />
                <Button type="button" variant="outline" size="icon" aria-label={visible ? "Hide API key" : "Show API key"}
                  onClick={() => setVisible(value => !value)}>{visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}</Button>
              </div>
              {error && <p id="elevenlabs-key-error" role="alert" className="text-sm text-destructive">{error}</p>}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={busy}>{busy && <LoaderCircle aria-hidden="true" className="motion-safe:animate-spin" />}
                {busy ? "Connecting..." : connected ? "Save replacement key" : "Connect ElevenLabs"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
