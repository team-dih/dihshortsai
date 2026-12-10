"use client";

import { ChevronsUpDown, CreditCard, Settings, Sparkles } from "lucide-react";
import Link from "next/link";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Menu, MenuPopup, MenuGroup, MenuItem, MenuGroupLabel, MenuSeparator, MenuTrigger,
} from "@/components/ui/menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";

export type AccountPlan = "free" | "creator" | "pro";

export type Account = {
  name: string;
  avatarUrl?: string;
  plan: AccountPlan;
};

const planLabels: Record<AccountPlan, string> = { free: "Free plan", creator: "Creator plan", pro: "Pro plan" };

// Demo account until auth exists.
export const demoAccount: Account = { name: "Demo User", plan: "free" };

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]!.toUpperCase()).join("") || "?";
}

export function AccountCard({ account = demoAccount }: { account?: Account }) {
  const { isMobile, setOpenMobile } = useSidebar();
  const plan = planLabels[account.plan];
  const close = () => { if (isMobile) setOpenMobile(false); };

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
          </MenuPopup>
        </Menu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
