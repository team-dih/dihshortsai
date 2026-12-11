import { readVideoRange, requestJson, SocialError, withoutAngleBrackets, type Provider, type VideoSource } from "./provider";
import type { StoredAccount } from "./session";

/** YouTube Data API v3: Google OAuth, then a resumable upload. A vertical video up to 3 minutes becomes a Short. */

const scopes = ["https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube.readonly"];

type GoogleTokens = { access_token: string; expires_in: number; refresh_token?: string };
type GoogleError = { error?: string | { message?: string; errors?: { reason?: string; message?: string }[] }; error_description?: string };

function googleError(status: number, body: unknown, fallback: string) {
  const error = (body as GoogleError | undefined)?.error;
  if (typeof error === "string") {
    return error === "invalid_grant"
      ? new SocialError("YouTube access has expired or was removed. Connect YouTube again.", 401, true)
      : new SocialError(fallback, status);
  }
  const reason = error?.errors?.[0]?.reason;
  if (status === 401) return new SocialError("YouTube access has expired or was removed. Connect YouTube again.", 401, true);
  if (reason === "quotaExceeded" || reason === "uploadLimitExceeded") {
    return new SocialError("YouTube's upload limit was reached. Try again tomorrow.", 429);
  }
  if (reason === "youtubeSignupRequired") return new SocialError("This Google account has no YouTube channel. Create one on YouTube, then connect again.", 403, true);
  return new SocialError(error?.message ? `YouTube: ${error.message}` : fallback, status);
}

async function tokenRequest(fields: Record<string, string>) {
  return requestJson<GoogleTokens>("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(fields),
  }, (status, body) => googleError(status, body, "Google did not accept the sign-in. Try connecting again."));
}

const toTokens = (tokens: GoogleTokens, refreshToken?: string) => ({
  accessToken: tokens.access_token, refreshToken: tokens.refresh_token ?? refreshToken,
  expiresAt: Date.now() + tokens.expires_in * 1000, issuedAt: Date.now(),
});

const auth = (account: Pick<StoredAccount, "accessToken">) => ({ Authorization: `Bearer ${account.accessToken}` });

/** Sends the video to the upload session, resuming from what YouTube already has if a request fails. */
async function sendVideo(session: string, account: StoredAccount, video: VideoSource) {
  let offset = 0;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const body = offset === 0 ? (await fetch(video.url, { cache: "no-store" })).body : await readVideoRange(video, offset, video.size - 1);
      const response = await fetch(session, {
        method: "PUT",
        headers: {
          ...auth(account), "Content-Type": "video/mp4", "Content-Length": String(video.size - offset),
          ...(offset > 0 && { "Content-Range": `bytes ${offset}-${video.size - 1}/${video.size}` }),
        },
        body,
        // Streams a request body in Node's fetch.
        duplex: "half",
      } as RequestInit & { duplex: "half" });
      if (response.status === 200 || response.status === 201) return await response.json() as { id: string };
      if (response.status === 404) throw new SocialError("The YouTube upload expired. Try posting again.");
      if (response.status < 500 && response.status !== 308) throw googleError(response.status, await response.json().catch(() => undefined), "YouTube rejected the video.");
    } catch (error) {
      if (error instanceof SocialError) throw error;
    }
    // Ask how much arrived, then continue from there.
    const check = await fetch(session, { method: "PUT", headers: { ...auth(account), "Content-Length": "0", "Content-Range": `bytes */${video.size}` } }).catch(() => undefined);
    if (check && (check.status === 200 || check.status === 201)) return await check.json() as { id: string };
    const range = check?.headers.get("Range")?.match(/bytes=0-(\d+)/);
    offset = range ? Number(range[1]) + 1 : 0;
    await new Promise(resolve => setTimeout(resolve, 1000 * 2 ** attempt));
  }
  throw new SocialError("The upload to YouTube kept failing. Try again.");
}

export const youtube: Provider = {
  authorizeUrl(app, redirectUri, state) {
    return "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({
      client_id: app.clientId, redirect_uri: redirectUri, response_type: "code", scope: scopes.join(" "),
      // A refresh token, issued again on every consent, so posting keeps working after an hour.
      access_type: "offline", prompt: "consent", include_granted_scopes: "true", state,
    });
  },

  async connect(app, redirectUri, code) {
    const tokens = toTokens(await tokenRequest({
      client_id: app.clientId, client_secret: app.clientSecret, code, grant_type: "authorization_code", redirect_uri: redirectUri,
    }));
    const channels = await requestJson<{ items?: { id: string; snippet?: { title?: string; customUrl?: string; thumbnails?: { default?: { url?: string } } } }[] }>(
      "https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true", { headers: auth(tokens) },
      (status, body) => googleError(status, body, "Could not read your YouTube channel."));
    const channel = channels.items?.[0];
    if (!channel) throw new SocialError("This Google account has no YouTube channel. Create one on YouTube, then connect again.", 403);
    return {
      ...tokens, id: channel.id, name: channel.snippet?.title || "YouTube channel",
      handle: channel.snippet?.customUrl, avatar: channel.snippet?.thumbnails?.default?.url,
    };
  },

  async refresh(app, account) {
    if (account.expiresAt - Date.now() > 2 * 60_000) return;
    if (!account.refreshToken) throw new SocialError("Connect YouTube again to keep posting.", 401, true);
    return toTokens(await tokenRequest({
      client_id: app.clientId, client_secret: app.clientSecret, grant_type: "refresh_token", refresh_token: account.refreshToken,
    }), account.refreshToken);
  },

  async revoke(_app, account) {
    await fetch("https://oauth2.googleapis.com/revoke", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token: account.refreshToken ?? account.accessToken }),
    }).catch(() => undefined);
  },

  async publish(account, video, details) {
    const options = details.youtube;
    if (!options) throw new SocialError("Choose YouTube's title and visibility.", 400);
    const title = withoutAngleBrackets(options.title).trim().slice(0, 100) || "Short";
    const response = await fetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
      method: "POST",
      headers: {
        ...auth(account), "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Length": String(video.size), "X-Upload-Content-Type": "video/mp4",
      },
      body: JSON.stringify({
        snippet: { title, description: withoutAngleBrackets(details.caption).slice(0, 5000) },
        status: { privacyStatus: options.privacy, selfDeclaredMadeForKids: options.madeForKids },
      }),
      cache: "no-store",
    }).catch(() => undefined);
    if (!response) throw new SocialError("Could not reach YouTube. Try again.");
    if (!response.ok) throw googleError(response.status, await response.json().catch(() => undefined), "YouTube did not start the upload.");
    const session = response.headers.get("Location");
    if (!session) throw new SocialError("YouTube did not start the upload. Try again.");
    const { id } = await sendVideo(session, account, video);
    return { state: "done", url: `https://www.youtube.com/shorts/${id}` };
  },
};
