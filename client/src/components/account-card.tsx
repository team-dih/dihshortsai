"use client";

import { ChevronsUpDown, CircleArrowUp, CreditCard, LogOut, Moon, Plus, Settings, Sun, Zap } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useCallback, useEffect, useState } from "react";
import type { User } from "@supabase/auth-js";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Menu, MenuPopup, MenuItem, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { toastManager } from "@/components/ui/toast";
import { authConfigured, authFetch, getAuthClient } from "@/lib/supabase-auth";
import { cn } from "@/lib/utils";

export type AccountPlan = "free" | "creator" | "pro" | "studio";

export type Account = {
  name: string;
  email?: string;
  avatarUrl?: string;
  plan: AccountPlan;
  credits?: number;
  /** Plan credits granted each month, for the usage bar. */
  monthlyCredits?: number;
  planCredits?: number;
};

type CreditBalance = { plan: string; monthlyCredits: number; planCredits: number; topupCredits: number };

const planLabels: Record<AccountPlan, string> = { free: "Free", creator: "Creator", pro: "Pro", studio: "Studio" };

// Fallback identity for the guest workspace.
export const demoAccount: Account = { name: "Demo User", plan: "free" };

async function fetchBalance(): Promise<CreditBalance | null> {
  try {
    const response = await authFetch("/api/credits");
    return response.ok ? await response.json() as CreditBalance : null;
  } catch {
    return null;
  }
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]!.toUpperCase()).join("") || "?";
}

export function AccountCard({ account: fallback = demoAccount }: { account?: Account }) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(authConfigured);
  const [signingOut, setSigningOut] = useState(false);
  const [balance, setBalance] = useState<CreditBalance | null>(null);
  const { isMobile, setOpenMobile } = useSidebar();
  const meta = user?.user_metadata ?? {};
  const fullName: unknown = meta.full_name;
  const avatar: unknown = meta.avatar_url ?? meta.picture;
  const account: Account = user
    ? {
      ...fallback,
      name: typeof fullName === "string" && fullName.trim() ? fullName : user.email ?? "Cliploom user",
      email: user.email,
      avatarUrl: typeof avatar === "string" ? avatar : fallback.avatarUrl,
      ...(balance && {
        plan: balance.plan in planLabels ? balance.plan as AccountPlan : "free",
        credits: balance.planCredits + balance.topupCredits,
        planCredits: balance.planCredits,
        monthlyCredits: balance.monthlyCredits,
      }),
    }
    : fallback;
  const plan = planLabels[account.plan];
  const usage = account.monthlyCredits ? Math.min(1, (account.planCredits ?? 0) / account.monthlyCredits) : 0;
  const close = () => { if (isMobile) setOpenMobile(false); };
  const userId = user?.id;

  useEffect(() => {
    if (!authConfigured) return;
    const { data: { subscription } } = getAuthClient().onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  // On failure the last balance stays; the next open of the menu tries again.
  const refreshCredits = useCallback(() => fetchBalance().then(next => { if (next) setBalance(next); }), []);

  useEffect(() => {
    if (userId) void refreshCredits();
  }, [userId, refreshCredits]);

  async function signOut() {
    setSigningOut(true);
    try {
      const { error } = await getAuthClient().signOut({ scope: "local" });
      if (error) throw error;
      close();
      router.replace("/login");
    } catch {
      toastManager.add({ type: "error", title: "Could not log out. Try again." });
    } finally {
      setSigningOut(false);
    }
  }

  const identity = (size: string) => <>
    <Avatar className={cn(size, "rounded-full")}>
      {account.avatarUrl && <AvatarImage src={account.avatarUrl} alt="" referrerPolicy="no-referrer" />}
      <AvatarFallback className="rounded-full text-xs bg-secondary">{initials(account.name)}</AvatarFallback>
    </Avatar>
    <span className="grid min-w-0 flex-1 text-left leading-tight">
      <span className="truncate text-[14px] font-medium text-foreground">{account.name}</span>
      <span className="truncate text-[12.5px] text-muted-foreground">{account.email ?? `${plan} plan`}</span>
    </span>
  </>;

  const item = "gap-3 rounded-lg px-2.5 py-2 text-[14px] [&_svg]:size-[18px] [&_svg]:text-muted-foreground";

  if (loading) return (
    <div aria-hidden="true" className="flex h-[52px] items-center gap-2.5 rounded-2xl bg-sidebar-accent/60 px-2 group-data-[collapsible=icon]:size-10 group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-1">
      <Skeleton className="size-9 shrink-0 rounded-full" />
      <div className="grid flex-1 gap-1.5 group-data-[collapsible=icon]:hidden">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-3 w-32" />
      </div>
    </div>
  );

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <Menu onOpenChange={(open) => { if (open && userId) void refreshCredits(); }}>
          <MenuTrigger
            render={<SidebarMenuButton size="lg" tooltip={account.name} aria-label={`Account: ${account.name}, ${plan} plan`}
              className="h-[52px] gap-2.5 rounded-2xl! bg-muted hover:bg-secondary/60 px-2 data-popup-open:bg-sidebar-accent group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-1!" />}
          >
            {identity("size-9")}
            <ChevronsUpDown className="ml-auto size-4 text-muted-foreground" aria-hidden="true" />
          </MenuTrigger>
          <MenuPopup align="start" side={isMobile ? "bottom" : "right"} sideOffset={8}
            className="bg-popover w-[min(18.5rem,calc(100vw-1.5rem))] rounded-2xl before:rounded-[calc(1rem-1px)] [&>div]:p-1.5">
            <div className="flex items-center gap-2.5 px-2 pt-1.5 pb-2.5">
              {identity("size-10")}
              <span className="shrink-0 self-start rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">{plan}</span>
            </div>

            <div className="mx-0.5 mb-1.5 rounded-xl border bg-sidebar/30 p-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
                  <Zap aria-hidden="true" className="size-4 text-blue-500" /> Credits
                </span>
                <Link href="/billing" onClick={close}
                  className="inline-flex h-7 items-center gap-1 rounded-full bg-muted px-2.5 text-[13px] font-medium transition-colors hover:bg-accent">
                  <Plus aria-hidden="true" className="size-3.5" /> Add
                </Link>
              </div>
              <p className="mt-1 text-xl font-semibold tabular-nums">
                {(account.credits ?? 0).toLocaleString()} <span className="text-sm font-normal text-muted-foreground">left</span>
              </p>
              <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-foreground/10">
                <div className="h-full rounded-full bg-blue-500 transition-[width]" style={{ width: `${usage * 100}%` }} />
              </div>
              <p className="mt-2.5 text-xs text-muted-foreground">Voiceovers, AI scripts and video exports</p>
            </div>

            {account.plan !== "studio" && (
              <MenuItem className={cn(item, "[&_svg]:text-blue-500")} render={<Link href="/billing" />} onClick={close}>
                <CircleArrowUp aria-hidden="true" /> Upgrade plan
              </MenuItem>
            )}
            <MenuItem className={item} render={<Link href="/billing" />} onClick={close}>
              <CreditCard aria-hidden="true" /> Usage and billing
            </MenuItem>
            <MenuSeparator className="my-1.5" />
            <MenuItem className={item} render={<Link href="/settings" />} onClick={close}>
              <Settings aria-hidden="true" /> Settings
            </MenuItem>
            <MenuSeparator className="my-1.5" />
            <div className="flex items-center gap-3 px-2.5 py-1.5 text-[14px]">
              <Moon aria-hidden="true" className="size-[18px] text-muted-foreground" />
              Appearance
              <div role="group" aria-label="Theme" className="ml-auto flex rounded-full bg-muted p-0.5">
                {([["light", Sun], ["dark", Moon]] as const).map(([value, Icon]) => (
                  <button key={value} type="button" aria-label={`${value} theme`} aria-pressed={resolvedTheme === value}
                    onClick={() => setTheme(value)}
                    className="grid size-7 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-sm">
                    <Icon aria-hidden="true" className="size-4" />
                  </button>
                ))}
              </div>
            </div>
            {user && <>
              <MenuSeparator className="my-1.5" />
              <MenuItem className={item} disabled={signingOut} onClick={() => void signOut()}>
                <LogOut aria-hidden="true" /> Log out
              </MenuItem>
            </>}
          </MenuPopup>
        </Menu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
