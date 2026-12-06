"use client";

import { ArrowLeft, ChevronRight, Moon, Sun, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useTheme } from "next-themes";
import { Sidebar, SidebarProvider, SidebarHeader, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";

export type SidebarItem = {
  id: string;
  label: string;
  icon: LucideIcon;
  showChevron?: boolean;
  href?: string;
};

export type SidebarSection = {
  id: string;
  label?: string;
  items: readonly SidebarItem[];
};

type AppSidebarProps = {
  title: string;
  icon: LucideIcon;
  sections: readonly SidebarSection[];
  dashboardHref?: string;
  activeItem?: string;
  onSelect?: (id: string) => void;
  action?: { label: string; href: string; icon: LucideIcon };
};

function WorkspaceNavigation({ title, icon: Brand, sections, activeItem, onSelect, action, dashboardHref }: AppSidebarProps) {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = !isMobile && state === "collapsed";
  function select(id: string) {
    if (isMobile) setOpenMobile(false);
    onSelect?.(id);
  }

  return (
    <Sidebar variant="floating" collapsible="icon" aria-label={title}>
      <SidebarHeader className="studio-brand">
        <div className="flex items-center gap-2.5">
          {!collapsed && <>
            <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-sidebar-foreground text-sidebar"><Brand aria-hidden="true" className="size-5" strokeWidth={1.8} /></span>
            <span className="flex-1 truncate text-base font-semibold tracking-tight">{title}</span>
          </>}
          <SidebarTrigger title={collapsed ? "Expand navigation" : "Close navigation"}
            aria-label={collapsed ? "Expand navigation" : "Close navigation"} aria-expanded={!collapsed} />
        </div>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label="Workspace">
          {action && <SidebarGroup>
            <SidebarMenuButton tooltip={action.label} aria-label={action.label} render={<Link href={action.href} />}
              onClick={() => select(action.href)} className="bg-sidebar-accent font-medium">
              <action.icon /><span>{action.label}</span>
            </SidebarMenuButton>
          </SidebarGroup>}
          {sections.map(section => <SidebarGroup key={section.id}>
            {section.label && !collapsed && <SidebarGroupLabel>{section.label}</SidebarGroupLabel>}
            <SidebarMenu>
              {section.items.map(({ id, href, icon: Icon, label, showChevron }) => (
                <SidebarMenuItem key={id}>
                  <SidebarMenuButton render={href ? <Link href={href} /> : undefined}
                    aria-label={label} tooltip={label} isActive={activeItem === id}
                    aria-current={activeItem === id ? (href ? "page" : "true") : undefined}
                    onClick={() => select(id)}>
                    <Icon /><span>{label}</span>{showChevron && !collapsed && <ChevronRight className="ml-auto" />}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>)}
        </nav>
      </SidebarContent>
      <SidebarFooter className="studio-utilities">
        {dashboardHref && <SidebarMenuButton render={<Link href={dashboardHref} />} tooltip={{ children: "Back to dashboard", hidden: false }}
          aria-label="Back to dashboard" onClick={() => setOpenMobile(false)}>
          <ArrowLeft />
        </SidebarMenuButton>}
        <ThemeToggle />
      </SidebarFooter>
    </Sidebar>
  );
}

export function AppSidebar({ children, ...props }: AppSidebarProps & { children: ReactNode }) {
  return (
    <TooltipProvider>
      <SidebarProvider>
        <WorkspaceNavigation {...props} />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-12 items-center px-3 md:hidden">
            <SidebarTrigger aria-label="Open navigation" />
          </header>
          {children}
        </div>
      </SidebarProvider>
    </TooltipProvider>
  );
}

function ThemeToggle() {
  const { setTheme } = useTheme();
  return (
    <>
      <SidebarMenuButton className="dark:hidden" tooltip={{ children: "Switch to dark theme", hidden: false }} aria-label="Switch to dark theme" onClick={() => setTheme("dark")}>
        <Moon aria-hidden="true" />
      </SidebarMenuButton>
      <SidebarMenuButton className="hidden dark:flex" tooltip={{ children: "Switch to light theme", hidden: false }} aria-label="Switch to light theme" onClick={() => setTheme("light")}>
        <Sun aria-hidden="true" />
      </SidebarMenuButton>
    </>
  );
}
