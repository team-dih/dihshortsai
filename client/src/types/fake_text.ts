import type { SpeechSettings } from "../lib/speech-config";
import type { VoiceEffect } from "../lib/voice-effects";
import type { ChoiceSettings, RoundNarration } from "../lib/choice-reel";
import type { CaptionsSettings } from "../lib/captions";
import type { RedditSettings } from "../lib/reddit-story";
import type { TopListSettings } from "../lib/top-list";
import type { SplitSettings } from "../lib/split-screen";

interface Participant {
    displayName: string,
    avater: string | null,
    role: "incomming" | "outgoing",
    voiceId: string,
    speech?: SpeechSettings,
    /** Speed and pitch applied to this speaker's saved clips, without regenerating them. */
    effects?: VoiceEffect,
    voiceSpeed: number
};

interface Message {
  id: string;
  senderId: string;
  text: string;
  image?: { id: string; name: string };
  vineBoom?: boolean;
  audio?: MessageAudioRef;
  audioOutdated?: boolean;
  trimVoiceEndMs?: number;
}

export type MessageAudioRef = { assetId: string; durationSeconds: number };

export type BackgroundCrop = { zoom: number; horizontal: number; vertical: number };

export type BackgroundClip = { name: string; url: string };

export type BackgroundVideo =
    | ({ source: "library" } & BackgroundClip)
    | { source: "upload"; name: string; id: string };

type BackgroundSettings = { source?: "none" | "minecraft" } | (BackgroundVideo & { crop: BackgroundCrop });

interface AppearenceSettings {
    borderRadius?: number;
    textSize?: number;
    textWeight?: number;
    chatWidth?: number;
    chatPosition?: "top" | "center" | "bottom";
    contactHeader?: "first" | "always";
    messageTransitionMs?: number;
    messageDelayMs?: number;
    trimVoiceEndMs?: number;
    messageEasing?: import("../lib/reel-timeline").MessageEasing;
};

interface AudioSettings {
    boomVolume?: number;
    speech?: SpeechSettings;
    voiceover?: boolean;
};

export type Choice = { text: string; imageId?: string; symbol: string };
export type ChoiceRound = { id: string; choices: [Choice, Choice]; percent: number; narration?: RoundNarration };

export interface VideoProject {
    rounds?: ChoiceRound[];
    choiceSettings?: ChoiceSettings;
    captions?: CaptionsSettings;
    reddit?: RedditSettings;
    topList?: TopListSettings;
    split?: SplitSettings;
    id: string,
    name: string,
    participants: [Participant, Participant],
    messages: Message[],
    background: BackgroundSettings,
    appearence: AppearenceSettings,
    audio: AudioSettings
};
