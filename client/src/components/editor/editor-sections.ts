import { AudioLines, BookOpenText, Captions, Columns2, FileText, Film, Gamepad2, Heading, Image as ImageIcon, LayoutTemplate, ListOrdered, MessagesSquare, Palette, PanelTop, Rows2, Timer, UsersRound } from "lucide-react";
import type { SidebarSection } from "@/components/app-sidebar";

export const editorSections = [
  {
    id: "script",
    label: "Script",
    items: [
      { id: "participants", label: "Participants", icon: UsersRound },
      { id: "conversation", label: "Conversation", icon: MessagesSquare },
    ],
  },
  {
    id: "visuals",
    label: "Visuals",
    items: [
      { id: "background", label: "Background", icon: ImageIcon },
      { id: "appearance", label: "Appearance", icon: Palette },
      { id: "timing", label: "Timing", icon: Timer },
    ],
  },
  {
    id: "sound",
    label: "Sound",
    items: [{ id: "audio", label: "Audio", icon: AudioLines }],
  },
] as const satisfies readonly SidebarSection[];

export const choiceSections = [
  { id: "script", label: "Script", items: [{ id: "rounds", label: "Rounds", icon: Columns2 }] },
  { id: "settings", label: "Settings", items: [
    { id: "appearance", label: "Appearance", icon: Palette },
    { id: "audio", label: "Audio", icon: AudioLines },
    { id: "timing", label: "Timing", icon: Timer },
  ] },
];

export const captionsSections = [
  { id: "source", label: "Source", items: [{ id: "video", label: "Video", icon: Film }] },
  { id: "captions", label: "Captions", items: [
    { id: "transcript", label: "Transcript", icon: Captions },
    { id: "style", label: "Style", icon: Palette },
  ] },
];

export const topListSections = [
  { id: "script", label: "Script", items: [
    { id: "clips", label: "Clips", icon: ListOrdered },
    { id: "title", label: "Title", icon: Heading },
  ] },
  { id: "visuals", label: "Visuals", items: [
    { id: "layout", label: "Layout", icon: LayoutTemplate },
    { id: "style", label: "Style", icon: Palette },
  ] },
  { id: "sound", label: "Sound", items: [{ id: "voiceover", label: "Voiceover", icon: AudioLines }] },
] as const satisfies readonly SidebarSection[];

export const splitSections = [
  { id: "source", label: "Source", items: [
    { id: "video", label: "Clip", icon: Film },
    { id: "gameplay", label: "Gameplay", icon: Gamepad2 },
  ] },
  { id: "visuals", label: "Visuals", items: [{ id: "layout", label: "Layout", icon: Rows2 }] },
  { id: "captions", label: "Captions", items: [
    { id: "transcript", label: "Transcript", icon: Captions },
    { id: "style", label: "Style", icon: Palette },
  ] },
] as const satisfies readonly SidebarSection[];

export const redditSections = [
  { id: "script", label: "Script", items: [
    { id: "post", label: "Post", icon: FileText },
    { id: "story", label: "Story", icon: BookOpenText },
  ] },
  { id: "visuals", label: "Visuals", items: [
    { id: "background", label: "Background", icon: ImageIcon },
    { id: "card", label: "Post card", icon: PanelTop },
    { id: "captions", label: "Captions", icon: Captions },
  ] },
  { id: "sound", label: "Sound", items: [{ id: "narration", label: "Narration", icon: AudioLines }] },
] as const satisfies readonly SidebarSection[];

export type Section = (typeof redditSections)[number]["items"][number]["id"];

const postOnly: readonly Section[] = ["post", "card"];

/** The Story template: the Reddit Story editor without the post card. */
export const storySections = redditSections.map(section => ({ ...section, items: section.items.filter(item => !postOnly.includes(item.id)) }));
