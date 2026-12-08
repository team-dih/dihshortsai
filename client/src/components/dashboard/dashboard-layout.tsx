"use client";

import type { ReactNode } from "react";
import { CreditCard, FolderOpen, LayoutGrid, PanelsTopLeft, Settings } from "lucide-react";
import { usePathname } from "next/navigation";

import { AppSidebar, type SidebarSection } from "@/components/app-sidebar";
import { CreateVideoMenu } from "@/components/dashboard/create-video-menu";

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
  {
    id: "account",
    label: "Account",
    items: [
      { id: "/billing", href: "/billing", label: "Billing", icon: CreditCard },
      { id: "/settings", href: "/settings", label: "Settings", icon: Settings },
    ],
  },
] satisfies SidebarSection[];

export function DashboardLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <AppSidebar
      title="Cliploom"
      sections={sections}
      activeItem={pathname}
      action={<CreateVideoMenu />}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-[clamp(1.25rem,5.5%,4rem)] pt-8 pb-14 md:pt-14">
        {children}
      </div>
    </AppSidebar>
  );
}
