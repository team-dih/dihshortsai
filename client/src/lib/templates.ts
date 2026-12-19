import { newProjectSpeechSettings } from "./speech-config";
import { newCaptionsSettings } from "./captions";
import { newRedditSettings, newStorySettings } from "./reddit-story";
import { newTopListSettings } from "./top-list";
import { newSplitSettings } from "./split-screen";
import type { ChoiceRound, VideoProject } from "@/types/fake_text";

function newProject(): VideoProject {
  return {
      id: crypto.randomUUID(),
      name: "Untitled Fake Text",
      participants: [
        { displayName: "Participant 1", avater: null, role: "incomming", voiceId: "", voiceSpeed: 1 },
        { displayName: "Participant 2", avater: null, role: "outgoing", voiceId: "", voiceSpeed: 1 },
      ],
      messages: [],
      background: {},
      appearence: {},
      audio: { speech: { ...newProjectSpeechSettings } },
  };
}

export function newRound(): ChoiceRound {
  return { id: crypto.randomUUID(), choices: [
    { text: "Be able to fly", symbol: "🪽" }, { text: "Be invisible", symbol: "🫥" },
  ], percent: 58 };
}

export const templates = {
  "fake-text": {
    name: "Fake Text",
    description: "Turn a text conversation into a vertical video.",
    createProject: newProject,
  },
  "would-you-rather": {
    name: "Would You Rather",
    description: "Give viewers two choices, then reveal the split.",
    createProject: (): VideoProject => ({ ...newProject(), name: "Untitled Would You Rather", rounds: [newRound()] }),
  },
  "auto-captions": {
    name: "Auto Captions",
    description: "Upload a video and add word-by-word captions.",
    createProject: (): VideoProject => ({ ...newProject(), name: "Untitled Auto Captions", captions: newCaptionsSettings() }),
  },
  story: {
    name: "Story",
    description: "Any story, narrated with captions over gameplay.",
    createProject: (): VideoProject => ({
      ...newProject(), name: "Untitled Story", reddit: newStorySettings(),
      background: { source: "library", name: "bg3.mp4", url: "/backgrounds/bg3.mp4", crop: { zoom: 1, horizontal: 50, vertical: 50 } },
    }),
  },
  "reddit-stories": {
    name: "Reddit Story",
    description: "A narrated Reddit post and story with captions over gameplay.",
    createProject: (): VideoProject => ({
      ...newProject(), name: "Untitled Reddit Story", reddit: newRedditSettings(),
      background: { source: "library", name: "bg1.mp4", url: "/backgrounds/bg1.mp4", crop: { zoom: 1, horizontal: 50, vertical: 50 } },
    }),
  },
  "top-5": {
    name: "Top 5",
    description: "Rank your clips and count down to #1 with voiceover and bass drops.",
    createProject: (): VideoProject => ({
      ...newProject(), name: "Untitled Top 5", topList: newTopListSettings(),
      // The gameplay under the clips in the split-screen layout.
      background: { source: "library", name: "bg2.mp4", url: "/backgrounds/bg2.mp4", crop: { zoom: 1, horizontal: 50, vertical: 50 } },
    }),
  },
  "split-screen": {
    name: "Split Screen",
    description: "Your clip on top, gameplay below, captions on the seam.",
    createProject: (): VideoProject => ({
      ...newProject(), name: "Untitled Split Screen", split: newSplitSettings(),
      captions: newCaptionsSettings(),
      background: { source: "library", name: "bg3.mp4", url: "/backgrounds/bg3.mp4", crop: { zoom: 1, horizontal: 50, vertical: 50 } },
    }),
  },
};

export type TemplateId = keyof typeof templates;

export function editorHref(projectId: string) {
  return `/editor/${projectId}`;
}
