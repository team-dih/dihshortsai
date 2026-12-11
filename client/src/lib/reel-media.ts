import { readCachedMedia } from "./media-store";
import { readBackgroundFile } from "./background-files";
import { readVoiceClip } from "./voice-clips";
import type { BackgroundCrop, BackgroundVideo } from "../types/fake_text";

export type ReelMediaRequest = {
  background: (BackgroundVideo & { crop: BackgroundCrop }) | null;
  imageIds: string[];
  /** Voice clip ids from voiceClipId: a saved clip and its speed and pitch effect. */
  audioIds: string[];
  musicId?: string;
  choiceReel?: boolean;
  /** Shown when a voice clip is no longer saved; defaults to the Fake Text or Would You Rather wording. */
  missingVoiceMessage?: string;
};

async function dimensions(src: string) {
  const element = document.createElement("video");
  try {
    await new Promise<void>((resolve, reject) => {
      element.onloadedmetadata = () => resolve();
      element.onerror = () => reject(new Error("The background video could not be opened."));
      element.preload = "metadata";
      element.src = src;
    });
    return { width: element.videoWidth, height: element.videoHeight };
  } finally {
    element.onloadedmetadata = null;
    element.onerror = null;
    element.removeAttribute("src");
    element.load();
  }
}

export async function loadReelMedia({ background, audioIds, imageIds, musicId, choiceReel, missingVoiceMessage }: ReelMediaRequest) {
  const urls: string[] = [];
  function urlFor(blob: Blob) {
    const src = URL.createObjectURL(blob);
    urls.push(src);
    return src;
  }
  const dispose = () => urls.forEach(url => URL.revokeObjectURL(url));
  try {
    const voices: Record<string, string> = {};
    const clips = await Promise.all(audioIds.map(readVoiceClip));
    for (const [index, clip] of clips.entries()) {
      if (!clip) throw new Error(missingVoiceMessage ?? (choiceReel ? "A narrator clip is missing. Generate narration again in Audio." : "A saved voice clip is missing. Generate it again in Conversation."));
      voices[audioIds[index]] = urlFor(clip);
    }
    const images: Record<string, string> = {};
    const imageRatios: Record<string, number> = {};
    const imageFiles = await Promise.all(imageIds.map(id => readCachedMedia<Blob>("images", id)));
    for (const [index, file] of imageFiles.entries()) {
      if (!file) throw new Error("A message image is missing. Attach it again in Conversation.");
      const id = imageIds[index];
      const image = new Image();
      image.src = images[id] = urlFor(file);
      await image.decode();
      imageRatios[id] = image.naturalHeight / image.naturalWidth;
    }
    let layer = null;
    if (background) {
      let src: string;
      if (background.source === "upload") {
        const file = await readBackgroundFile(background.id);
        if (!file) throw new Error("Upload the background video again to preview this project.");
        src = urlFor(file);
      } else {
        src = new URL(background.url, location.origin).href;
      }
      const natural = await dimensions(src);
      const scale = Math.max(1080 / natural.width, 1920 / natural.height) * background.crop.zoom;
      const width = natural.width * scale;
      const height = natural.height * scale;
      layer = { src, width, height, left: (1080 - width) * background.crop.horizontal / 100, top: (1920 - height) * background.crop.vertical / 100 };
    }
    let musicSrc: string | undefined;
    if (musicId) {
      const file = await readCachedMedia<Blob>("music", musicId);
      if (!file) throw new Error("The music file is missing. Upload it again in Audio.");
      musicSrc = urlFor(file);
    }
    return { voices, images, imageRatios, background: layer, musicSrc, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}
