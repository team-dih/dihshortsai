import { reelFps } from "./reel-timeline";
import type { ChoiceRound, MessageAudioRef } from "../types/fake_text";

export const choiceFonts = {
  Impact: 'Impact, "Arial Black", sans-serif',
  Arial: "Arial, sans-serif",
  Georgia: "Georgia, serif",
  Verdana: "Verdana, sans-serif",
};

export const defaultChoiceAppearance = {
  topColor: "#e71035", bottomColor: "#159cda", textColor: "#ffffff",
  winningColor: "#21db75", losingColor: "#ff584f", borderColor: "#111111",
  font: "Impact" as keyof typeof choiceFonts, weight: 900, size: 84, borderWidth: 6, textBorderWidth: 8, imageBackground: false,
  imageWidthPercent: 65, cardWidthPercent: 80, cardHeightPercent: 100,
};
export type ChoiceSettings = {
  appearance?: Partial<typeof defaultChoiceAppearance>;
  thinkingSeconds?: number;
  resultSeconds?: number;
  music?: "default" | "upload" | "off";
  upload?: { id: string; name: string };
  musicVolume?: number;
  effectsVolume?: number;
  voiceId?: string;
  narrationEnabled?: boolean;
};

export function roundScript(round: ChoiceRound) {
  const [a, b] = round.choices.map(choice => choice.text.trim());
  return a && b ? `${a}. Or ${b}.` : "";
}

export type RoundNarration = MessageAudioRef & { voiceId: string; script: string };

export function roundNarration(round: ChoiceRound, settings: ChoiceSettings) {
  const clip = round.narration;
  if (settings.narrationEnabled !== false && clip && clip.voiceId === settings.voiceId && clip.script === roundScript(round)) return clip;
}

export function buildChoiceTimeline(rounds: ChoiceRound[], settings: ChoiceSettings) {
  const thinkFrames = Math.round((settings.thinkingSeconds ?? 3) * reelFps);
  const resultFrames = Math.round((settings.resultSeconds ?? 2) * reelFps);
  let durationInFrames = 0;
  const cues = rounds.map(round => {
    const narration = roundNarration(round, settings);
    const introFrames = Math.ceil((narration?.durationSeconds ?? 0) * reelFps);
    const from = durationInFrames;
    durationInFrames += introFrames + thinkFrames + resultFrames;
    return { from, introFrames, reveal: introFrames + thinkFrames, narration };
  });
  return { cues, thinkFrames, resultFrames, durationInFrames: Math.max(1, durationInFrames) };
}
