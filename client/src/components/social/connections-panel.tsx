"use client";

import { LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toastManager } from "@/components/ui/toast";
import { connectSocial, disconnectSocial, loadSocialAccounts, useSocialAccounts } from "@/lib/social/client";
import { isPlatform, platformInfo, platforms, type Platform } from "@/lib/social/platforms";
import { AccountChip } from "./account-chip";
import { PlatformTile } from "./platform-icon";

/** One row per platform: what posting there does, and connect or disconnect. */
export function ConnectionsPanel() {
  const { loaded, data, connecting, error } = useSocialAccounts();
  const [disconnecting, setDisconnecting] = useState<Platform>();

  useEffect(() => {
    void loadSocialAccounts();
    // Back from a full-page sign-in (when the popup was blocked): confirm, then tidy the address.
    const query = new URLSearchParams(location.search);
    const connected = query.get("connected");
    const failed = query.get("social_error");
    if (isPlatform(connected)) toastManager.add({ type: "success", title: `${platformInfo[connected].name} connected` });
    if (failed) toastManager.add({ type: "error", title: "Could not connect", description: failed });
    if (connected || failed) history.replaceState(null, "", location.pathname);
  }, []);

  useEffect(() => {
    if (error) toastManager.add({ type: "error", title: "Could not connect", description: error });
  }, [error]);

  async function disconnect(platform: Platform) {
    setDisconnecting(platform);
    try {
      await disconnectSocial(platform);
    } catch (cause) {
      toastManager.add({ type: "error", title: cause instanceof Error ? cause.message : "Could not disconnect." });
    } finally {
      setDisconnecting(undefined);
    }
  }

  return <Card framed className="divide-y overflow-hidden">
    {platforms.map(platform => {
      const info = platformInfo[platform];
      const entry = data?.[platform];
      return <div key={platform} className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4 sm:px-6">
        <div className="flex min-w-0 flex-1 basis-64 items-center gap-3">
          <PlatformTile platform={platform} />
          <div className="min-w-0 space-y-0.5">
            <p className="text-sm font-medium">{info.name}</p>
            <p className="text-[13px] text-pretty text-muted-foreground">{info.summary}{info.requirement && `. ${info.requirement}`}.</p>
          </div>
        </div>
        <div className="flex min-h-9 items-center gap-3">
          {!loaded ? <Skeleton className="h-8 w-24" />
            : !entry?.available ? <span className="text-[13px] text-muted-foreground">Not set up on this server</span>
            : entry.account ? <>
              <AccountChip account={entry.account} className="max-w-48" />
              <Button variant="ghost" size="sm" disabled={disconnecting === platform} onClick={() => void disconnect(platform)}>
                {disconnecting === platform ? "Disconnecting…" : "Disconnect"}
              </Button>
            </>
            : <Button variant="outline" size="sm" disabled={connecting === platform} onClick={() => connectSocial(platform)}>
              {connecting === platform && <LoaderCircle aria-hidden="true" className="motion-safe:animate-spin" />}
              {connecting === platform ? "Waiting for sign-in…" : "Connect"}
            </Button>}
        </div>
      </div>;
    })}
  </Card>;
}
