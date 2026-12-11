/** The platforms a finished video can be posted to. Shared by the browser and the server. */

export const platforms = ["youtube", "tiktok", "instagram"] as const;
export type Platform = (typeof platforms)[number];

export const isPlatform = (value: unknown): value is Platform => platforms.includes(value as Platform);

export const platformInfo: Record<Platform, {
  name: string;
  /** What posting does there, in a few words. */
  summary: string;
  /** Requirement worth knowing before connecting. */
  requirement?: string;
  captionLimit: number;
  /** Longest video the platform accepts here, in seconds. */
  maxSeconds: number;
  minSeconds?: number;
}> = {
  youtube: { name: "YouTube", summary: "Posts as a Short to your channel", captionLimit: 5000, maxSeconds: 180 },
  tiktok: { name: "TikTok", summary: "Posts to your TikTok profile", captionLimit: 2200, maxSeconds: 600 },
  instagram: {
    name: "Instagram", summary: "Posts as a Reel", requirement: "Needs a professional (business or creator) account",
    captionLimit: 2200, maxSeconds: 900, minSeconds: 3,
  },
};

/** What the browser may know about a connected account: never its tokens. */
export type AccountView = { name: string; handle?: string; avatar?: string };

export type AccountsResponse = Record<Platform, { available: boolean; account: AccountView | null }>;

export type YouTubeDetails = { title: string; privacy: "public" | "unlisted" | "private"; madeForKids: boolean };
export type TikTokPrivacy = "PUBLIC_TO_EVERYONE" | "MUTUAL_FOLLOW_FRIENDS" | "FOLLOWER_OF_CREATOR" | "SELF_ONLY";
export type TikTokDetails = {
  privacy: TikTokPrivacy;
  allowComments: boolean;
  allowDuet: boolean;
  allowStitch: boolean;
  /** Commercial content disclosure: promoting the creator's own business, or a third party's. */
  yourBrand: boolean;
  brandedContent: boolean;
};
export type InstagramDetails = { shareToFeed: boolean };

export type PublishDetails = {
  caption: string;
  youtube?: YouTubeDetails;
  tiktok?: TikTokDetails;
  instagram?: InstagramDetails;
};

/** TikTok's creator_info: what this creator may choose when posting. */
export type TikTokCreator = {
  nickname: string;
  username: string;
  avatar?: string;
  privacyOptions: TikTokPrivacy[];
  commentDisabled: boolean;
  duetDisabled: boolean;
  stitchDisabled: boolean;
  maxSeconds: number;
};

export type PublishResult =
  | { state: "processing"; id: string }
  | { state: "done"; url?: string }
  | { state: "failed"; error: string };
