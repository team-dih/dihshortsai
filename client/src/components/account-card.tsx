"use client";

import { ChevronsUpDown, CreditCard, LogOut, Settings, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { User } from "@supabase/auth-js";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Menu, MenuPopup, MenuGroup, MenuItem, MenuGroupLabel, MenuSeparator, MenuTrigger,
} from "@/components/ui/menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { toastManager } from "@/components/ui/toast";
import { authConfigured, getAuthClient } from "@/lib/supabase-auth";

export type AccountPlan = "free" | "creator" | "pro";

export type Account = {
  name: string;
  avatarUrl?: string;
  plan: AccountPlan;
};

const planLabels: Record<AccountPlan, string> = { free: "Free plan", creator: "Creator plan", pro: "Pro plan" };

// Fallback identity for the guest workspace.
export const demoAccount: Account = { name: "Demo User", plan: "free" };

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]!.toUpperCase()).join("") || "?";
}

export function AccountCard({ account: fallback = demoAccount }: { account?: Account }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const { isMobile, setOpenMobile } = useSidebar();
  const fullName: unknown = user?.user_metadata.full_name;
  const account = user
    ? { ...fallback, name: typeof fullName === "string" && fullName.trim() ? fullName : user.email ?? "Cliploom user" }
    : fallback;
  const plan = planLabels[account.plan];
  const close = () => { if (isMobile) setOpenMobile(false); };

  useEffect(() => {
    if (!authConfigured) return;
    const { data: { subscription } } = getAuthClient().onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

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

  const identity = <>
    <Avatar className="size-9 rounded-lg after:rounded-lg">
      {account.avatarUrl && <AvatarImage src={account.avatarUrl} alt="" />}
      <AvatarFallback className="rounded-lg">{initials(account.name)}</AvatarFallback>
    </Avatar>
    <span className="grid min-w-0 flex-1 text-left leading-tight">
      <span className="truncate text-[13px] text-muted-foreground">{plan}</span>
      <span className="truncate text-[15px] font-medium">{account.name}</span>
    </span>
  </>;

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <Menu>
          <MenuTrigger
            render={<SidebarMenuButton size="lg" tooltip={`${account.name} · ${plan}`} aria-label={`Account: ${account.name}, ${plan}`}
              className="h-[60px] gap-2.5 rounded-xl border border-sidebar-border bg-(--studio-raised) px-2.5 shadow-(--studio-lift) hover:bg-sidebar-accent data-popup-open:bg-sidebar-accent group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:border-0 group-data-[collapsible=icon]:bg-transparent" />}
          >
            {identity}
            <ChevronsUpDown className="ml-auto text-muted-foreground" aria-hidden="true" />
          </MenuTrigger>
          <MenuPopup align="start" side={isMobile ? "bottom" : "right"} sideOffset={8} className="studio-account-menu w-60">
            <MenuGroup>
              <MenuGroupLabel className="flex items-center gap-2.5 px-1.5 py-1.5 font-normal text-foreground">{identity}</MenuGroupLabel>
            </MenuGroup>
            <MenuSeparator />
            {account.plan !== "pro" && <>
              <MenuItem render={<Link href="/billing" />} onClick={close}><Sparkles aria-hidden="true" /> Upgrade plan</MenuItem>
              <MenuSeparator />
            </>}
            <MenuItem render={<Link href="/settings" />} onClick={close}><Settings aria-hidden="true" /> Settings</MenuItem>
            <MenuItem render={<Link href="/billing" />} onClick={close}><CreditCard aria-hidden="true" /> Billing</MenuItem>
            {user && (
              <MenuItem disabled={signingOut} onClick={() => void signOut()}>
                <LogOut aria-hidden="true" /> Log out
              </MenuItem>
            )}
          </MenuPopup>
        </Menu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
