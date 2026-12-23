"use client";

import { ChevronRight, Plus } from "lucide-react";

import { templateIcons, templateIds, useStartProject } from "@/components/dashboard/use-start-project";
import { Menu, MenuGroup, MenuGroupLabel, MenuItem, MenuPopup, MenuTrigger } from "@/components/ui/menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { templates } from "@/lib/templates";

/** Primary sidebar action: opens a frosted menu of templates; picking one creates that project. */
export function CreateVideoMenu() {
  const { start, starting, ready } = useStartProject();
  const { isMobile, setOpenMobile } = useSidebar();

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <Menu>
          <MenuTrigger openOnHover={!isMobile} delay={60} closeDelay={180} render={<SidebarMenuButton tooltip="Create Video" aria-label="Create Video" className="studio-create" />}>
            <Plus aria-hidden="true" />
            <span>Create Video</span>
            <ChevronRight className="ml-auto" aria-hidden="true" />
          </MenuTrigger>
          <MenuPopup side={isMobile ? "bottom" : "right"} align="start" sideOffset={12} className="studio-glass-menu w-72 bg-popover/88! backdrop-blur-xl! dark:bg-popover/50! dark:backdrop-blur-[6px]! backdrop-saturate-150!">
            <MenuGroup>
              <MenuGroupLabel>New project from template</MenuGroupLabel>
              {templateIds.map(id => {
                const Icon = templateIcons[id];
                return (
                  <MenuItem key={id} disabled={!ready || starting !== null}
                    onClick={() => { if (isMobile) setOpenMobile(false); start(id); }}
                    className="items-start gap-3 rounded-lg px-2 py-2">
                    <span className="grid size-9 shrink-0 place-items-center rounded-md border border-foreground/10 bg-foreground/5">
                      <Icon className="size-4.5" aria-hidden="true" />
                    </span>
                    <span className="grid min-w-0 gap-0.5">
                      <span className="font-medium">{templates[id].name}</span>
                      <span className="text-xs leading-snug text-muted-foreground">{templates[id].description}</span>
                    </span>
                  </MenuItem>
                );
              })}
            </MenuGroup>
          </MenuPopup>
        </Menu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
