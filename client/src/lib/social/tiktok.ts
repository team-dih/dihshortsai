import type { TikTokCreator, TikTokPrivacy } from "./platforms";
import { readVideoRange, requestJson, SocialError, type Provider } from "./provider";
import type { StoredAccount } from "./session";

/**
 * TikTok Content Posting API (Direct Post): Login Kit OAuth, creator_info for what the creator may
 * choose, then the video sent in chunks (FILE_UPLOAD) and its status followed until it is posted.
 */

const api = "https://open.tiktokapis.com/v2";
const scopes = ["user.info.basic", "video.publish"];
const megabyte = 1024 * 1024;

type TikTokEnvelope<T> = { data?: T; error?: { code?: string; message?: string; log_id?: string } };
type TikTokTokens = { access_token: string; expires_in: number; refresh_token?: string; open_id?: string; error?: string; error_description?: string };

const messages: Record<string, string> = {
  access_token_invalid: "TikTok access has expired or was removed. Connect TikTok again.",
  scope_not_authorized: "TikTok posting permission is missing. Connect TikTok again and allow posting.",
  spam_risk_too_many_posts: "TikTok's daily posting limit for this account was reached. Try again tomorrow.",
  spam_risk_user_banned_from_posting: "TikTok is not allowing this account to post right now.",
  reached_active_user_cap: "This app has reached TikTok's daily limit of posting accounts. Try again tomorrow.",
  unaudited_client_can_only_post_to_private_accounts: "Until TikTok approves this app, videos can only be posted as private (Only me).",
  privacy_level_option_mismatch: "Choose who can view the video from the options TikTok offers.",
  rate_limit_exceeded: "TikTok is limiting requests right now. Try again in a minute.",
};

function tiktokError(status: number, body: unknown, fallback: string) {
  const error = (body as TikTokEnvelope<unknown> | undefined)?.error;
  const code = error?.code ?? "";
  const reconnect = code === "access_token_invalid" || code === "scope_not_authorized" || status === 401;
  return new SocialError(messages[code] ?? (error?.message ? `TikTok: ${error.message}` : fallback), reconnect ? 401 : status >= 500 ? 502 : status, reconnect);
}

async function call<T>(account: Pick<StoredAccount, "accessToken">, path: string, body: unknown, fallback: string) {
  const result = await requestJson<TikTokEnvelope<T>>(`${api}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${account.accessToken}`, "Content-Type": "application/json; charset=UTF-8" },
    body: JSON.stringify(body ?? {}),
  }, (status, body) => tiktokError(status, body, fallback));
  if (result.error?.code && result.error.code !== "ok") throw tiktokError(400, result, fallback);
  if (!result.data) throw new SocialError(fallback);
  return result.data;
}

async function tokenRequest(fields: Record<string, string>, fallback: string) {
  const tokens = await requestJson<TikTokTokens>(`${api}/oauth/token/`, {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(fields),
  }, () => new SocialError(fallback, 401, true));
  if (tokens.error || !tokens.access_token) throw new SocialError(fallback, 401, true);
  return tokens;
}

const toTokens = (tokens: TikTokTokens, refreshToken?: string) => ({
  accessToken: tokens.access_token, refreshToken: tokens.refresh_token ?? refreshToken,
  expiresAt: Date.now() + tokens.expires_in * 1000, issuedAt: Date.now(),
});

/** Chunks of 5–64 MB; a video up to 64 MB goes in one piece, and the last chunk takes the remainder. */
function chunking(size: number) {
  if (size <= 64 * megabyte) return { chunkSize: size, count: 1 };
  const chunkSize = 32 * megabyte;
  return { chunkSize, count: Math.floor(size / chunkSize) };
}

export const tiktok: Provider = {
  authorizeUrl(app, redirectUri, state) {
    return "https://www.tiktok.com/v2/auth/authorize/?" + new URLSearchParams({
      client_key: app.clientId, response_type: "code", scope: scopes.join(","), redirect_uri: redirectUri, state,
    });
  },

  async connect(app, redirectUri, code) {
    const tokens = toTokens(await tokenRequest({
      client_key: app.clientId, client_secret: app.clientSecret, code, grant_type: "authorization_code", redirect_uri: redirectUri,
    }, "TikTok did not accept the sign-in. Try connecting again."));
    const { user } = await requestJson<TikTokEnvelope<{ user: { open_id: string; display_name?: string; avatar_url?: string } }>>(
      `${api}/user/info/?fields=open_id,display_name,avatar_url`, { headers: { Authorization: `Bearer ${tokens.accessToken}` } },
      (status, body) => tiktokError(status, body, "Could not read your TikTok profile.")).then(result => {
      if (!result.data?.user) throw new SocialError("Could not read your TikTok profile.");
      return result.data;
    });
    return { ...tokens, id: user.open_id, name: user.display_name || "TikTok account", avatar: user.avatar_url };
  },

  async refresh(app, account) {
    if (account.expiresAt - Date.now() > 2 * 60_000) return;
    if (!account.refreshToken) throw new SocialError("Connect TikTok again to keep posting.", 401, true);
    return toTokens(await tokenRequest({
      client_key: app.clientId, client_secret: app.clientSecret, grant_type: "refresh_token", refresh_token: account.refreshToken,
    }, "TikTok access has expired. Connect TikTok again."), account.refreshToken);
  },

  async revoke(app, account) {
    await fetch(`${api}/oauth/revoke/`, {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_key: app.clientId, client_secret: app.clientSecret, token: account.accessToken }),
    }).catch(() => undefined);
  },

  async creator(account): Promise<TikTokCreator> {
    const info = await call<{
      creator_nickname?: string; creator_username?: string; creator_avatar_url?: string; privacy_level_options?: TikTokPrivacy[];
      comment_disabled?: boolean; duet_disabled?: boolean; stitch_disabled?: boolean; max_video_post_duration_sec?: number;
    }>(account, "/post/publish/creator_info/query/", {}, "Could not read your TikTok posting options.");
    return {
      nickname: info.creator_nickname || account.name, username: info.creator_username ?? "", avatar: info.creator_avatar_url,
      privacyOptions: info.privacy_level_options ?? [], commentDisabled: Boolean(info.comment_disabled),
      duetDisabled: Boolean(info.duet_disabled), stitchDisabled: Boolean(info.stitch_disabled),
      maxSeconds: info.max_video_post_duration_sec ?? 600,
    };
  },

  async publish(account, video, details) {
    const options = details.tiktok;
    if (!options) throw new SocialError("Choose who can view the TikTok.", 400);
    const { chunkSize, count } = chunking(video.size);
    const { publish_id, upload_url } = await call<{ publish_id: string; upload_url: string }>(account, "/post/publish/video/init/", {
      post_info: {
        title: details.caption.slice(0, 2200), privacy_level: options.privacy,
        disable_comment: !options.allowComments, disable_duet: !options.allowDuet, disable_stitch: !options.allowStitch,
        brand_organic_toggle: options.yourBrand, brand_content_toggle: options.brandedContent,
      },
      source_info: { source: "FILE_UPLOAD", video_size: video.size, chunk_size: chunkSize, total_chunk_count: count },
    }, "TikTok did not start the post.");
    for (let index = 0; index < count; index++) {
      const first = index * chunkSize;
      const last = index === count - 1 ? video.size - 1 : first + chunkSize - 1;
      const bytes = await readVideoRange(video, first, last);
      const response = await fetch(upload_url, {
        method: "PUT", body: bytes,
        headers: { "Content-Type": "video/mp4", "Content-Length": String(bytes.length), "Content-Range": `bytes ${first}-${last}/${video.size}` },
      }).catch(() => undefined);
      if (!response || (response.status !== 201 && response.status !== 206 && !response.ok)) {
        throw new SocialError("The upload to TikTok failed. Try again.");
      }
    }
    return { state: "processing", id: publish_id };
  },

  async status(account, id, username) {
    const result = await call<{ status: string; fail_reason?: string; publicaly_available_post_id?: (string | number)[] }>(
      account, "/post/publish/status/fetch/", { publish_id: id }, "Could not check the TikTok post.");
    if (result.status === "FAILED") return { state: "failed", error: `TikTok could not post the video${result.fail_reason ? ` (${result.fail_reason.replaceAll("_", " ")})` : ""}.` };
    if (result.status !== "PUBLISH_COMPLETE") return { state: "processing", id };
    const postId = result.publicaly_available_post_id?.[0];
    // Private posts have no public id: the person finds them on their profile.
    return { state: "done", url: postId && username ? `https://www.tiktok.com/@${username}/video/${postId}` : undefined };
  },
};
