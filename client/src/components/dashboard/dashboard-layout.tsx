"use client";

import { useState, type ReactNode } from "react";
import { CreditCard, FolderOpen, LayoutGrid, PanelsTopLeft, Settings, Share2 } from "lucide-react";
import { usePathname } from "next/navigation";

import { toolLinks } from "@/components/tools/catalog";
import { Wrench } from "lucide-react";
import { AppSidebar, type SidebarSection } from "@/components/app-sidebar";
import { CreateVideoMenu } from "@/components/dashboard/create-video-menu";
import { SearchCommand } from "@/components/dashboard/search-command";

const sections = [
  {
    id: "dashboard",
    label: "Workspace",
    items: [
      { id: "/dashboard", href: "/dashboard", label: "Overview", icon: LayoutGrid },
      { id: "/templates", href: "/templates", label: "Templates", icon: PanelsTopLeft },
      { id: "/projects", href: "/projects", label: "My Projects", icon: FolderOpen },
    ],
  },
  { id: "tools", label: "Tools", disclosure: Wrench, items: toolLinks },
  {
    id: "account",
    label: "Account",
    items: [
      { id: "/connections", href: "/connections", label: "Connections", icon: Share2 },
      { id: "/billing", href: "/billing", label: "Billing", icon: CreditCard },
      { id: "/settings", href: "/settings", label: "Settings", icon: Settings },
    ],
  },
] satisfies SidebarSection[];

export function DashboardLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // Highlight the clicked tab right away instead of waiting for the new page to load.
  const [clicked, setClicked] = useState<{ id: string; from: string; at: number }>();
  const navigating = Boolean(clicked && clicked.from === pathname && clicked.id !== pathname);
  const activeItem = navigating ? clicked!.id : pathname;

  return (
    <AppSidebar
      title="Cliploom"
      sections={sections}
      activeItem={activeItem}
      onSelect={id => setClicked({ id, from: pathname, at: Date.now() })}
      action={<CreateVideoMenu />}
      search={<SearchCommand />}
    >
      {clicked && (
        <div role="progressbar" aria-label="Loading page" className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden">
          <div key={clicked.at} className="h-full w-full origin-left animate-[nav-progress_300ms_forwards] bg-foreground/80" />
        </div>
      )}
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-[clamp(1.25rem,5%,3.5rem)] pt-8 pb-16 md:pt-12">
        {children}
      </div>
    </AppSidebar>
  );
}
