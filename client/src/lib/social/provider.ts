import type { Platform, PublishDetails, PublishResult, TikTokCreator } from "./platforms";
import type { StoredAccount } from "./session";

/** The app's credentials for one platform, from the server environment. */
export type AppCredentials = { clientId: string; clientSecret: string };

const env: Record<Platform, [string, string]> = {
  youtube: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"],
  instagram: ["INSTAGRAM_APP_ID", "INSTAGRAM_APP_SECRET"],
  tiktok: ["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET"],
};

export function credentials(platform: Platform): AppCredentials | undefined {
  const [id, secret] = env[platform];
  const clientId = process.env[id]?.trim();
  const clientSecret = process.env[secret]?.trim();
  return clientId && clientSecret ? { clientId, clientSecret } : undefined;
}

/** A failure to show the person. `reconnect` means the stored account no longer works. */
export class SocialError extends Error {
  constructor(message: string, readonly status = 502, readonly reconnect = false) {
    super(message);
  }
}

/** The rendered MP4, parked in temporary storage so each platform can fetch or receive it. */
export type VideoSource = { url: string; size: number };

export type Tokens = Pick<StoredAccount, "accessToken" | "refreshToken" | "expiresAt" | "issuedAt">;
export type Profile = Pick<StoredAccount, "id" | "name" | "handle" | "avatar">;

export type Provider = {
  authorizeUrl(app: AppCredentials, redirectUri: string, state: string): string;
  /** Exchanges the code from the callback for tokens, and reads who connected. */
  connect(app: AppCredentials, redirectUri: string, code: string): Promise<Tokens & Profile>;
  /** Fresh tokens when the access token is about to expire, or undefined when it is still good. */
  refresh(app: AppCredentials, account: StoredAccount): Promise<Tokens | undefined>;
  revoke?(app: AppCredentials, account: StoredAccount): Promise<void>;
  publish(account: StoredAccount, video: VideoSource, details: PublishDetails): Promise<PublishResult>;
  /** Follows up a post that is still processing; `username` builds TikTok links. */
  status?(account: StoredAccount, id: string, username?: string): Promise<PublishResult>;
  creator?(account: StoredAccount): Promise<TikTokCreator>;
};

/** JSON from a provider, turning network failures and unreadable answers into SocialErrors. */
export async function requestJson<T>(url: string, init: RequestInit, describe: (status: number, body: unknown) => SocialError): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { cache: "no-store", redirect: "error", ...init, signal: init.signal ?? AbortSignal.timeout(30_000) });
  } catch {
    throw new SocialError("Could not reach the platform. Try again.");
  }
  const body = await response.json().catch(() => undefined);
  if (!response.ok) throw describe(response.status, body);
  return body as T;
}

/** Reads `bytes first-last` of the stored video. */
export async function readVideoRange(video: VideoSource, first: number, last: number) {
  const response = await fetch(video.url, { headers: { Range: `bytes=${first}-${last}` }, cache: "no-store" }).catch(() => undefined);
  if (!response || (response.status !== 206 && response.status !== 200)) throw new SocialError("Could not read the uploaded video. Try again.");
  const bytes = new Uint8Array(await response.arrayBuffer());
  // A server that ignores Range sends the whole file.
  return response.status === 200 ? bytes.subarray(first, last + 1) : bytes;
}

/** Text a platform rejects: YouTube refuses angle brackets in titles and descriptions. */
export const withoutAngleBrackets = (text: string) => text.replace(/[<>]/g, "");
