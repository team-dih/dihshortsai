"use client";

import { ArrowLeft, ChevronRight, Moon, Search, Sun, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useTheme } from "next-themes";
import { AccountCard } from "@/components/account-card";
import { BrandLogo } from "@/components/brand-logo";
import { Sidebar, SidebarInput, SidebarInset, SidebarProvider, SidebarHeader, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { TooltipProvider } from "@/components/ui/tooltip";

export type SidebarItem = {
  id: string;
  label: string;
  icon: LucideIcon;
  showChevron?: boolean;
  href?: string;
  /** Also prefetch content that depends on the URL. Only for fully static pages, where it costs no server work. */
  prefetch?: boolean;
};

export type SidebarSection = {
  id: string;
  label?: string;
  disclosure?: LucideIcon;
  items: readonly SidebarItem[];
};

type AppSidebarProps = {
  title: string;
  sections: readonly SidebarSection[];
  dashboardHref?: string;
  activeItem?: string;
  onSelect?: (id: string) => void;
  /** Primary action rendered above the navigation groups. */
  action?: ReactNode;
  /** Replaces the navigation filter, e.g. with a command palette trigger. */
  search?: ReactNode;
  /** Sections are not known yet: show placeholder rows. */
  pending?: boolean;
};

function WorkspaceNavigation({ title, sections, activeItem, onSelect, action, dashboardHref, pending, search }: AppSidebarProps) {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = !isMobile && state === "collapsed";
  const [query, setQuery] = useState("");
  function select(id: string) {
    if (isMobile) setOpenMobile(false);
    onSelect?.(id);
  }

  const term = query.trim().toLowerCase();
  const visible = sections
    .map(section => ({ ...section, items: section.items.filter(item => !term || item.label.toLowerCase().includes(term)) }))
    .filter(section => section.items.length > 0);

  const menu = (items: readonly SidebarItem[]) => (
    <SidebarMenu>
      {items.map(({ id, href, prefetch, icon: Icon, label, showChevron }) => (
        <SidebarMenuItem key={id}>
          <SidebarMenuButton render={href ? <Link href={href} prefetch={prefetch} /> : undefined}
            aria-label={label} tooltip={label} isActive={activeItem === id}
            className="transition-[background-color,box-shadow,color,width,height,padding]! duration-200! ease-out!"
            aria-current={activeItem === id ? (href ? "page" : "true") : undefined}
            onClick={() => select(id)}>
            <Icon /><span>{label}</span>{showChevron && !collapsed && <ChevronRight className="ml-auto" />}
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );

  return (
    <Sidebar variant="inset" collapsible="icon" aria-label={title}>
      <SidebarHeader className="studio-brand">
        <Link href="/dashboard" aria-label="Cliploom dashboard" onClick={() => setOpenMobile(false)}
          className="flex h-8 w-fit items-center rounded-sm px-2">
          <BrandLogo mark={collapsed} alt="" />
        </Link>
        <AccountCard />
        {search ?? (!collapsed && <label className="studio-search">
          <Search aria-hidden="true" />
          <SidebarInput type="search" placeholder="Search" aria-label="Search navigation" value={query} onChange={event => setQuery(event.target.value)} />
        </label>)}
      </SidebarHeader>
      {action && <SidebarGroup className="studio-action">{action}</SidebarGroup>}
      <SidebarContent className="[scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <nav aria-label="Workspace">
          {visible.map(section => <SidebarGroup key={section.id} className={section.disclosure ? "-mt-2 py-0" : undefined}>
            {section.disclosure && section.label ? <Disclosure label={section.label} icon={section.disclosure} active={section.items.some(item => item.id === activeItem)}>
              {menu(section.items)}
            </Disclosure> : <>
              {section.label && !collapsed && <SidebarGroupLabel className="studio-group-label">{section.label}</SidebarGroupLabel>}
              {menu(section.items)}
            </>}
          </SidebarGroup>)}
          {pending ? <SidebarGroup role="status" aria-label="Loading navigation">
            {!collapsed && <Skeleton aria-hidden="true" className="mt-3 mb-2 ml-2 h-3 w-16" />}
            {["w-24", "w-28", "w-20"].map(width => <div key={width} aria-hidden="true" className="flex h-[38px] items-center gap-3 px-2.5">
              <Skeleton className="size-5 rounded-md" />{!collapsed && <Skeleton className={`h-3.5 ${width}`} />}
            </div>)}
          </SidebarGroup>
            : visible.length === 0 && <p className="px-5 py-2 text-sm text-muted-foreground">No matches</p>}
        </nav>
      </SidebarContent>
      <SidebarFooter className="studio-utilities">
        <SidebarTrigger title={collapsed ? "Expand navigation" : "Collapse navigation"}
          aria-label={collapsed ? "Expand navigation" : "Collapse navigation"} aria-expanded={!collapsed} />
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
      <SidebarProvider className="app-shell">
        <WorkspaceNavigation {...props} />
        {/* Content panel: bordered, rounded, inset from the window edges; it scrolls on its own. */}
        <SidebarInset className="min-w-0 md:peer-data-[variant=inset]:m-3 md:peer-data-[variant=inset]:ml-0 md:peer-data-[variant=inset]:peer-data-[state=collapsed]:ml-0 md:peer-data-[variant=inset]:h-[calc(100svh-1.5rem)] md:peer-data-[variant=inset]:overflow-y-auto md:peer-data-[variant=inset]:rounded-[20px] md:peer-data-[variant=inset]:border md:peer-data-[variant=inset]:border-border md:peer-data-[variant=inset]:shadow-[0_1px_3px_0_#0000000d] dark:md:peer-data-[variant=inset]:shadow-none">
          <header className="flex h-12 items-center gap-3 px-3 md:hidden">
            <SidebarTrigger aria-label="Open navigation" />
            <BrandLogo />
          </header>
          {children}
        </SidebarInset>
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

function Disclosure({ label, icon: Icon, active, children }: {
  label: string; icon: LucideIcon; active: boolean; children: ReactNode;
}) {
  const { state, isMobile, setOpen } = useSidebar();
  const collapsed = !isMobile && state === "collapsed";
  const [expanded, setExpanded] = useState(true);
  const visible = expanded && !collapsed;
  return <>
    <SidebarMenuButton aria-label={label} tooltip={label} aria-expanded={visible} isActive={active && !visible}
      onClick={() => {
        if (collapsed) setOpen(true);
        setExpanded(!visible);
      }}>
      <Icon /><span>{label}</span>
      {!collapsed && <ChevronRight aria-hidden="true"
        className={`ml-auto transition-transform duration-200 ease-out motion-reduce:transition-none ${visible ? "rotate-90" : ""}`} />}
    </SidebarMenuButton>
    {/* Stays mounted so it can animate: grid rows 0fr → 1fr eases the height open and closed. */}
    <div inert={!visible} aria-hidden={!visible}
      className={`grid transition-[grid-template-rows,opacity] duration-250 ease-[cubic-bezier(0.215,0.61,0.355,1)] motion-reduce:transition-none ${visible ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
      <div className="min-h-0 overflow-hidden">
        <div className={`ml-3 border-l border-sidebar-border pl-1 transition-transform duration-250 ease-[cubic-bezier(0.215,0.61,0.355,1)] motion-reduce:transition-none ${visible ? "translate-y-0" : "-translate-y-1"}`}>
          {children}
        </div>
      </div>
    </div>
  </>;
}
