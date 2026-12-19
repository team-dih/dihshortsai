import type { TemplateId } from "@/lib/templates";
import { narrationSegments } from "@/lib/reddit-story";
import { topListSegments } from "@/lib/top-list";
import type { VideoProject } from "@/types/fake_text";

export type ProgressStep = { id: string; label: string; done: boolean };

/** The Fake Text checklist, in order. */
export const fakeTextSteps = [
  { id: "cast", label: "Name both people" },
  { id: "script", label: "Write the conversation" },
  { id: "voices", label: "Choose two voices" },
  { id: "background", label: "Pick a background" },
  { id: "voiceover", label: "Generate voiceovers" },
] as const;

/** The steps a project goes through before export, read from what is saved in it. */
export function projectSteps(templateId: TemplateId, project: VideoProject): ProgressStep[] {
  const background = project.background;
  const hasBackground = "source" in background && (background.source === "library" || background.source === "upload");

  if (templateId === "auto-captions") {
    return [
      { id: "video", label: "Upload a video", done: Boolean(project.captions?.video) },
      { id: "captions", label: "Generate captions", done: (project.captions?.words.length ?? 0) > 0 },
      { id: "name", label: "Name your video", done: !project.name.startsWith("Untitled") },
    ];
  }

  if ((templateId === "reddit-stories" || templateId === "story") && project.reddit) {
    const { post, story, narration } = project.reddit;
    const segments = narrationSegments(project.reddit);
    return [
      ...(templateId === "reddit-stories" ? [{ id: "post", label: "Write the post title", done: Boolean(post.title.trim()) }] : []),
      { id: "story", label: "Write the story", done: Boolean(story.trim()) },
      { id: "voice", label: "Choose a narrator", done: Boolean(narration.voiceId) },
      { id: "voiceover", label: "Generate narration", done: segments.length > 0 && segments.every(segment => narration.clips?.[segment.key]) },
      { id: "background", label: "Pick a background", done: hasBackground },
    ];
  }

  if (templateId === "split-screen") {
    return [
      { id: "video", label: "Upload your clip", done: Boolean(project.captions?.video) },
      { id: "background", label: "Pick the gameplay", done: hasBackground },
      { id: "captions", label: "Generate captions", done: (project.captions?.words.length ?? 0) > 0 },
    ];
  }

  if (templateId === "top-5" && project.topList) {
    const list = project.topList;
    const items = list.items.slice(0, list.count);
    const segments = topListSegments(list);
    return [
      { id: "title", label: "Write a title", done: Boolean(list.title.trim()) },
      { id: "clips", label: `Upload ${list.count} clips`, done: items.length === list.count && items.every(item => item.video) },
      { id: "labels", label: "Label every spot", done: items.length === list.count && items.every(item => item.label.trim()) },
      { id: "voiceover", label: "Generate the voiceover", done: segments.every(segment => list.narration.clips?.[segment.key]) },
    ];
  }

  if (templateId === "would-you-rather") {
    return [
      { id: "name", label: "Name your video", done: !project.name.startsWith("Untitled") },
      { id: "rounds", label: "Write at least 3 rounds", done: (project.rounds?.length ?? 0) >= 3 },
      { id: "background", label: "Pick a background", done: hasBackground },
    ];
  }

  const [first, second] = project.participants;
  const messages = project.messages;
  const spoken = messages.filter((m) => !m.image);
  const done: Record<(typeof fakeTextSteps)[number]["id"], boolean> = {
    cast: first.displayName !== "Participant 1" && second.displayName !== "Participant 2",
    script: messages.length >= 2,
    voices: Boolean(first.voiceId && second.voiceId),
    background: hasBackground,
    voiceover: spoken.length > 0 && spoken.every((m) => m.audio && !m.audioOutdated),
  };
  return fakeTextSteps.map((step) => ({ ...step, done: done[step.id] }));
}
