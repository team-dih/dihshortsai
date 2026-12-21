"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownUp, ChevronRight, CornerDownLeft, CreditCard, FolderOpen, LayoutGrid, PanelsTopLeft, Search, Settings, Share2, type LucideIcon } from "lucide-react";

import { toolLinks } from "@/components/tools/catalog";
import { templateIcons, templateIds, useStartProject } from "@/components/dashboard/use-start-project";
import {
  Command, CommandCollection, CommandDialog, CommandDialogPopup, CommandDialogTrigger, CommandEmpty, CommandFooter, CommandGroup, CommandGroupLabel,
  CommandInput, CommandItem, CommandList,
} from "@/components/ui/command";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { useSidebar } from "@/components/ui/sidebar";
import { useProjectStore } from "@/lib/project-store";
import { editorHref, templates, type TemplateId } from "@/lib/templates";

type Entry = { value: string; label: string; hint?: string; icon: LucideIcon; run: () => void };
type Group = { value: string; items: Entry[] };

// Templates that edit an existing video rather than starting from a script.
// Keycap styling measured from the design: #2e2e2e caps with near-white glyphs in dark mode.
const key = "h-5 min-w-5 rounded-md bg-muted px-1.5 text-[11px] font-semibold text-foreground/80 dark:bg-[#2e2e2e] dark:text-[#e9e9e9] [&_svg]:size-3";
const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

const tools = new Set<TemplateId>(["auto-captions", "split-screen"]);

const pages = [
  { href: "/dashboard", label: "Dashboard", hint: "Home and overview", icon: LayoutGrid },
  { href: "/projects", label: "My Projects", hint: "Browse and manage projects", icon: FolderOpen },
  { href: "/templates", label: "Templates", hint: "Every format you can create", icon: PanelsTopLeft },
  { href: "/connections", label: "Connections", hint: "Linked social accounts", icon: Share2 },
  { href: "/billing", label: "Billing", hint: "Plan, credits and invoices", icon: CreditCard },
  { href: "/settings", label: "Settings", hint: "Account and appearance", icon: Settings },
];

/** Sidebar search button: opens a command palette over tools, templates and projects (also ⌘K / Ctrl+K). */
export function SearchCommand() {
  const [open, setOpen] = useState(false);
  const { isMobile, state } = useSidebar();
  const collapsed = !isMobile && state === "collapsed";

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandDialogTrigger aria-label="Search" aria-keyshortcuts="Control+K Meta+K"
        className="flex h-10 w-full items-center gap-2.5 rounded-[10px] border border-sidebar-border bg-(--studio-raised) px-3 text-[15px] text-muted-foreground shadow-(--studio-lift) transition-colors hover:text-foreground dark:border-transparent group-data-[collapsible=icon]:size-10 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0">
        <Search aria-hidden="true" className="size-5 shrink-0" />
        {!collapsed && <>
          <span className="flex-1 text-left">Search</span>
          <KbdGroup><Kbd>Ctrl</Kbd><Kbd>K</Kbd></KbdGroup>
        </>}
      </CommandDialogTrigger>
        <CommandDialogPopup aria-label="Command palette"
          className="max-h-[min(36rem,80dvh)] max-w-[42.5rem] overflow-hidden rounded-[1.25rem] border-border before:hidden dark:border-[#303030] dark:bg-[#191919] **:data-[slot=autocomplete-start-addon]:text-muted-foreground dark:**:data-[slot=autocomplete-start-addon]:text-[#969696] **:data-[slot=scroll-area-viewport]:mask-none">
          <SearchResults close={() => setOpen(false)} />
        </CommandDialogPopup>
    </CommandDialog>
  );
}

// The dialog portal mounts its children only while the palette is in use.
function SearchResults({ close }: { close: () => void }) {
  const router = useRouter();
  const { start } = useStartProject();
  const projects = useProjectStore((state) => state.projects);
  const { isMobile, setOpenMobile } = useSidebar();

  const groups = useMemo<Group[]>(() => {
    const entry = (id: TemplateId): Entry => ({
      value: `template:${id}`, label: templates[id].name, hint: templates[id].description, icon: templateIcons[id], run: () => start(id),
    });
    return [
      { value: "Navigation", items: pages.map((page) => ({ value: page.href, label: page.label, hint: page.hint, icon: page.icon, run: () => router.push(page.href) })) },
      { value: "Tools", items: [...templateIds.filter((id) => tools.has(id)).map(entry), ...toolLinks.map(({ href, label, icon, hint }) => ({ value: href, label, icon, hint, run: () => router.push(href) }))] },
      { value: "Templates", items: templateIds.filter((id) => !tools.has(id)).map(entry) },
      {
        value: "Projects",
        items: projects.map(({ templateId, project }) => ({
          value: `project:${project.id}`, label: project.name, hint: templates[templateId] ? `${templates[templateId].name} project` : "Project",
          icon: templateIcons[templateId] ?? FolderOpen, run: () => router.push(editorHref(project.id)),
        })),
      },
    ].filter((group) => group.items.length > 0);
  }, [projects, router, start]);

  function pick(item: Entry) {
    close();
    if (isMobile) setOpenMobile(false);
    item.run();
  }

  return (
    <Command items={groups} itemToStringValue={(item: unknown) => (item as Entry).label}>
      <CommandInput placeholder="Search..." className="text-[15px] placeholder:text-muted-foreground dark:placeholder:text-[#717171]" />
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden border-t dark:border-[#242424]">
        <CommandEmpty className="text-sm text-muted-foreground dark:text-[#929292]">No results found.</CommandEmpty>
        <CommandList className="not-empty:px-2 not-empty:pt-2 not-empty:pb-2">
          {(group: Group) => (
            <CommandGroup key={group.value} items={group.items} className="not-first:mt-2">
              <CommandGroupLabel className="px-3 pt-2 pb-1.5 text-xs font-normal text-muted-foreground dark:text-[#969696]">{group.value}</CommandGroupLabel>
              <CommandCollection>
                {(item: Entry) => (
                  <CommandItem key={item.value} value={item} onClick={() => pick(item)}
                    className="group min-h-[3.375rem] gap-3 rounded-[0.625rem] px-3 py-2 data-highlighted:bg-muted dark:data-highlighted:bg-[#262626]">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted transition-colors dark:bg-[#2e2e2e] dark:group-data-highlighted:bg-[#383838]">
                      <item.icon aria-hidden="true" className="size-4 text-foreground/80 dark:text-[#b4b4b4]" />
                    </span>
                    <span className="grid min-w-0 flex-1 gap-0.5 leading-tight">
                      <span className="truncate text-[15px] font-medium text-foreground dark:text-[#ededed]">{item.label}</span>
                      {item.hint && <span className="truncate text-[13px] text-muted-foreground dark:text-[#929292]">{item.hint}</span>}
                    </span>
                    <ChevronRight aria-hidden="true" className="size-4 text-foreground opacity-0 transition-opacity group-data-highlighted:opacity-100 dark:text-[#ededed]" />
                  </CommandItem>
                )}
              </CommandCollection>
            </CommandGroup>
          )}
        </CommandList>
      </div>
      <CommandFooter className="relative rounded-none border-t bg-muted/50 px-5 py-2.5 text-[13px] text-muted-foreground dark:border-[#272727] dark:bg-[#212121] dark:text-[#959595]">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <Kbd className={key}><ArrowDownUp aria-label="Up and down arrows" /></Kbd> Navigate
          </span>
          <span className="flex items-center gap-1.5">
            <Kbd className={key}><CornerDownLeft aria-label="Enter" /></Kbd> Open
          </span>
          <span className="flex items-center gap-1.5">
            <Kbd className={key}>esc</Kbd> Close
          </span>
        </div>
        <KbdGroup>
          <Kbd className={key}>{isMac ? "⌘" : "Ctrl"}</Kbd>
          <Kbd className={key}>K</Kbd>
        </KbdGroup>
      </CommandFooter>
    </Command>
  );
}
