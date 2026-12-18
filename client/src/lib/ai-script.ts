import { creditRate } from "@/lib/pricing";

/** "Generate with AI": the options in the dialog and the shapes /api/script takes and returns. */

/** Templates with a script to write. Auto Captions has none: its text comes from the uploaded video. */
export type ScriptTemplate = "fake-text" | "would-you-rather" | "reddit-stories" | "story";

export const scriptCredits = creditRate("script");

export const maxIdeaCharacters = 500;

export const scriptTones = [
  { value: "any", label: "Best fit for the idea" },
  { value: "funny", label: "Funny" },
  { value: "dramatic", label: "Dramatic" },
  { value: "messy", label: "Messy drama" },
  { value: "scary", label: "Scary" },
  { value: "wholesome", label: "Wholesome" },
] as const;
export type ScriptTone = (typeof scriptTones)[number]["value"];

export const scriptLengths = ["short", "medium", "long"] as const;
export type ScriptLength = (typeof scriptLengths)[number];

export const scriptTemplates: Record<ScriptTemplate, {
  name: string;
  /** What the script replaces, as in "Replaces the current conversation". */
  subject: string;
  placeholder: string;
  lengths: Record<ScriptLength, string>;
}> = {
  "fake-text": {
    name: "Fake Text",
    subject: "conversation",
    placeholder: "My best friend texts me from my boyfriend's phone by accident",
    lengths: { short: "About 25 s", medium: "About 45 s", long: "About 75 s" },
  },
  "would-you-rather": {
    name: "Would You Rather",
    subject: "rounds",
    placeholder: "Impossible choices about money and superpowers",
    lengths: { short: "3 rounds", medium: "5 rounds", long: "8 rounds" },
  },
  "reddit-stories": {
    name: "Reddit Story",
    subject: "post title and story",
    placeholder: "AITA for leaving my brother's wedding after hearing his speech",
    lengths: { short: "About 35 s", medium: "About 1 min", long: "About 2.5 min" },
  },
  story: {
    name: "Story",
    subject: "story",
    placeholder: "A night guard notices the same car on every camera",
    lengths: { short: "About 35 s", medium: "About 1 min", long: "About 2.5 min" },
  },
};

export type ScriptRequest = {
  template: ScriptTemplate;
  /** Empty lets the AI pick a premise. */
  idea: string;
  tone: ScriptTone;
  length: ScriptLength;
  /** Fake Text: the name the contact already has, if the user set one. */
  contactName?: string;
};

export type GeneratedScripts = {
  "fake-text": { contactName: string; messages: { sender: "them" | "me"; text: string; boom: boolean }[] };
  "would-you-rather": { rounds: { choices: [{ text: string; symbol: string }, { text: string; symbol: string }]; percent: number }[] };
  "reddit-stories": { title: string; community: string; story: string };
  story: { story: string };
};
