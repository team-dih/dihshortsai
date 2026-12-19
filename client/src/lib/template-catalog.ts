/**
 * Every Cliploom format shown on the site, in one place.
 *
 * - `status`: only mark a template "available" once it can actually be used in the app.
 *   Everything else is shown as "Coming soon".
 * - `video`: path to a vertical (9:16) MP4 in /public. Leave it out to show the
 *   animated placeholder described by `preview` instead. Encode it small: it always plays
 *   muted in a frame at most ~240px wide, so 540px wide, no audio track and `-movflags +faststart`.
 * - `poster`: a still of the video's first frame, shown until the video plays.
 */

export type TemplateStatus = "available" | "coming-soon";

export type TemplateCategory = "Stories" | "Interactive" | "Tools";

export type TemplatePreview =
  | { kind: "chat"; contact: string; messages: { from: "me" | "them"; text: string }[] }
  | { kind: "versus"; prompt: string; options: [string, string]; layout: "stacked" | "side-by-side" }
  | { kind: "quiz"; prompt: string; options: string[]; answer?: number; big?: string }
  | { kind: "story"; title: string; meta: string; caption: string; layout: "post" | "gameplay" | "split" }
  | { kind: "captions"; words: string[]; slides?: boolean }
  | { kind: "clipper" }
  | { kind: "ranking"; title: string; items: string[] };

export type Template = {
  slug: string;
  name: string;
  category: TemplateCategory;
  status: TemplateStatus;
  description: string;
  video?: string;
  poster?: string;
  preview: TemplatePreview;
};

export const templateCategories: TemplateCategory[] = ["Stories", "Interactive", "Tools"];

export const templates: Template[] = [
  {
    slug: "fake-text",
    name: "iMessage / Fake Text Stories",
    category: "Stories",
    status: "available",
    description: "Write a conversation and get a chat-style story with typing bubbles, timing and sound.",
    video: "/demos/faketext.mp4",
    poster: "/demos/faketext.webp",
    preview: {
      kind: "chat",
      contact: "Maya",
      messages: [
        { from: "them", text: "did you see what jake posted??" },
        { from: "me", text: "no what happened" },
        { from: "them", text: "ok don't freak out" },
        { from: "me", text: "maya. what did he post" },
      ],
    },
  },
  {
    slug: "would-you-rather",
    name: "Would You Rather",
    category: "Interactive",
    status: "available",
    description: "Two choices, a countdown and a vote reveal, generated from your list of questions.",
    video: "/demos/wyr.mp4",
    poster: "/demos/wyr.webp",
    preview: {
      kind: "versus",
      prompt: "Would you rather…",
      options: ["Only whisper forever", "Only shout forever"],
      layout: "stacked",
    },
  },
  {
    slug: "reddit-stories",
    name: "Reddit Stories",
    category: "Stories",
    status: "available",
    description: "Turn a text post into a narrated story with a post card intro over background gameplay.",
    preview: {
      kind: "story",
      title: "My roommate labels every egg in the fridge",
      meta: "Posted by u/throwaway · 4h",
      caption: "so it started when",
      layout: "post",
    },
  },
  {
    slug: "top-5",
    name: "Top 5 Rankings",
    category: "Interactive",
    status: "available",
    description: "Upload your clips, rank them and count down to #1 with voiceover and bass-boosted transitions.",
    preview: {
      kind: "ranking",
      title: "Top 5 craziest clutches",
      items: ["Last-second save", "Water bucket MLG", "1 HP escape", "Blind shot", "Bed defended"],
    },
  },
  {
    slug: "roblox-rants",
    name: "Roblox Rants",
    category: "Stories",
    status: "coming-soon",
    description: "Fast voiceover rants with punchy captions over your own Roblox gameplay footage.",
    preview: {
      kind: "story",
      title: "Rant",
      meta: "Your gameplay clip",
      caption: "and then he says",
      layout: "gameplay",
    },
  },
  {
    slug: "ai-storytelling",
    name: "AI Storytelling with Gameplay",
    category: "Stories",
    status: "coming-soon",
    description: "Draft a short story with a local AI model, narrate it and pair it with gameplay.",
    preview: {
      kind: "story",
      title: "Story",
      meta: "Narrated",
      caption: "the door was already open",
      layout: "gameplay",
    },
  },
  {
    slug: "this-or-that",
    name: "This or That",
    category: "Interactive",
    status: "coming-soon",
    description: "Side-by-side picks with quick cuts, made for comment-section debates.",
    preview: {
      kind: "versus",
      prompt: "This or that?",
      options: ["Beach", "Mountains"],
      layout: "side-by-side",
    },
  },
  {
    slug: "quiz-trivia",
    name: "Quiz and Trivia Videos",
    category: "Interactive",
    status: "coming-soon",
    description: "Multiple-choice questions with a timer and an answer reveal.",
    preview: {
      kind: "quiz",
      prompt: "Which planet has the most moons?",
      options: ["Jupiter", "Saturn", "Neptune", "Mars"],
      answer: 1,
    },
  },
  {
    slug: "riddles",
    name: "Riddle Videos",
    category: "Interactive",
    status: "coming-soon",
    description: "A riddle, a countdown to think, then the answer.",
    preview: {
      kind: "quiz",
      prompt: "What has keys but can't open locks?",
      options: [],
      big: "?",
    },
  },
  {
    slug: "guess-the-emoji",
    name: "Guess the Emoji",
    category: "Interactive",
    status: "coming-soon",
    description: "Emoji puzzles for movies, songs or anything else, with timed reveals.",
    preview: {
      kind: "quiz",
      prompt: "Guess the movie",
      options: [],
      big: "🦁👑",
    },
  },
  {
    slug: "never-have-i-ever",
    name: "Never Have I Ever",
    category: "Interactive",
    status: "coming-soon",
    description: "Statement cards paced for viewers to play along at home.",
    preview: {
      kind: "quiz",
      prompt: "Never have I ever…",
      options: ["fallen asleep in class"],
      big: "🙊",
    },
  },
  {
    slug: "split-screen",
    name: "Split-Screen Videos",
    category: "Tools",
    status: "available",
    description: "Your clip on top, gameplay below and word-by-word captions on the seam, transcribed on your device.",
    preview: {
      kind: "story",
      title: "Your clip",
      meta: "Top",
      caption: "Gameplay",
      layout: "split",
    },
  },
  {
    slug: "narrated-slideshows",
    name: "Narrated Slideshows",
    category: "Tools",
    status: "coming-soon",
    description: "Turn your images and a script into a slideshow with voiceover and captions.",
    preview: { kind: "captions", words: ["five", "places", "you", "have", "to", "visit"], slides: true },
  },
  {
    slug: "auto-captions",
    name: "Auto Captions",
    category: "Tools",
    status: "available",
    description: "Word-by-word captions for your own videos, transcribed locally.",
    preview: { kind: "captions", words: ["captions", "that", "keep", "up", "with", "you"] },
  },
  {
    slug: "ai-clipper",
    name: "AI Clipper",
    category: "Tools",
    status: "coming-soon",
    description: "Find the strongest moments in a long video and cut them into vertical clips.",
    preview: { kind: "clipper" },
  },
];

export const availableTemplates = templates.filter((t) => t.status === "available");
