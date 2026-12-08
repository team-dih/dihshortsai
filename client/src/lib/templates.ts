import { newProjectSpeechSettings } from "./speech-config";
import { newCaptionsSettings } from "./captions";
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
};

export type TemplateId = keyof typeof templates;

export function editorHref(projectId: string) {
  return `/editor/${projectId}`;
}
