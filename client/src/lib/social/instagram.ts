import { requestJson, SocialError, type Provider } from "./provider";

/**
 * Instagram API with Instagram Login (no Facebook Page needed): Business Login, a long-lived token,
 * then a Reels container that Instagram fetches from the video's URL, published once it is processed.
 */

const graph = "https://graph.instagram.com/v27.0";
const scopes = ["instagram_business_basic", "instagram_business_content_publish"];
const day = 24 * 60 * 60_000;

type GraphError = { error?: { message?: string; code?: number; error_subcode?: number; error_user_msg?: string; error_user_title?: string } | string; error_message?: string };

function graphError(status: number, body: unknown, fallback: string) {
  const value = body as GraphError | undefined;
  const error = typeof value?.error === "object" ? value.error : undefined;
  // 190: the token is invalid or expired.
  if (error?.code === 190 || status === 401) return new SocialError("Instagram access has expired or was removed. Connect Instagram again.", 401, true);
  if (error?.code === 4 || error?.code === 17 || error?.code === 32 || error?.code === 613) {
    return new SocialError("Instagram is limiting requests or posts right now. Try again later.", 429);
  }
  const message = error?.error_user_msg || error?.message || value?.error_message;
  return new SocialError(message ? `Instagram: ${message}` : fallback, status >= 500 ? 502 : status);
}

const get = <T,>(path: string, params: Record<string, string>, fallback: string) =>
  requestJson<T>(`${path}?${new URLSearchParams(params)}`, {}, (status, body) => graphError(status, body, fallback));

const post = <T,>(path: string, params: Record<string, string>, fallback: string) =>
  requestJson<T>(path, {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(params),
  }, (status, body) => graphError(status, body, fallback));

/** Some Instagram answers wrap the object in `data: [ … ]`. */
const unwrap = <T,>(value: T | { data?: T[] }) => (value && typeof value === "object" && "data" in value && Array.isArray(value.data) ? value.data[0] : value) as T;

export const instagram: Provider = {
  authorizeUrl(app, redirectUri, state) {
    return "https://www.instagram.com/oauth/authorize?" + new URLSearchParams({
      client_id: app.clientId, redirect_uri: redirectUri, response_type: "code", scope: scopes.join(","), state,
    });
  },

  async connect(app, redirectUri, code) {
    const form = new FormData();
    for (const [key, value] of Object.entries({
      client_id: app.clientId, client_secret: app.clientSecret, grant_type: "authorization_code", redirect_uri: redirectUri,
      // Instagram appends "#_" to the code in some redirects; it is not part of the code.
      code: code.replace(/#_$/, ""),
    })) form.set(key, value);
    const short = unwrap(await requestJson<{ access_token: string } | { data?: { access_token: string }[] }>(
      "https://api.instagram.com/oauth/access_token", { method: "POST", body: form },
      (status, body) => graphError(status, body, "Instagram did not accept the sign-in. Try connecting again.")));
    const long = await get<{ access_token: string; expires_in: number }>("https://graph.instagram.com/access_token",
      { grant_type: "ig_exchange_token", client_secret: app.clientSecret, access_token: short.access_token },
      "Instagram did not issue a lasting sign-in. Try connecting again.");
    const profile = unwrap(await get<{ user_id: string; username: string; name?: string; profile_picture_url?: string; account_type?: string }>(
      `${graph}/me`, { fields: "user_id,username,name,profile_picture_url,account_type", access_token: long.access_token },
      "Could not read your Instagram profile."));
    return {
      accessToken: long.access_token, expiresAt: Date.now() + long.expires_in * 1000, issuedAt: Date.now(),
      id: String(profile.user_id), name: profile.name || profile.username, handle: `@${profile.username}`, avatar: profile.profile_picture_url,
    };
  },

  async refresh(_app, account) {
    const left = account.expiresAt - Date.now();
    if (left <= 0) throw new SocialError("Instagram access has expired. Connect Instagram again.", 401, true);
    // Long-lived tokens last 60 days and can be renewed once they are a day old.
    if (left > 30 * day || Date.now() - account.issuedAt < day) return;
    const token = await get<{ access_token: string; expires_in: number }>("https://graph.instagram.com/refresh_access_token",
      { grant_type: "ig_refresh_token", access_token: account.accessToken }, "Could not renew Instagram access.");
    return { accessToken: token.access_token, expiresAt: Date.now() + token.expires_in * 1000, issuedAt: Date.now() };
  },

  async publish(account, video, details) {
    const container = await post<{ id: string }>(`${graph}/${account.id}/media`, {
      media_type: "REELS", video_url: video.url, caption: details.caption.slice(0, 2200),
      share_to_feed: String(details.instagram?.shareToFeed ?? true), access_token: account.accessToken,
    }, "Instagram did not accept the video.");
    return { state: "processing", id: container.id };
  },

  async status(account, id) {
    const container = await get<{ status_code?: string; status?: string }>(`${graph}/${id}`,
      { fields: "status_code,status", access_token: account.accessToken }, "Could not check the Reel's progress.");
    if (container.status_code === "IN_PROGRESS" || !container.status_code) return { state: "processing", id };
    if (container.status_code === "ERROR") return { state: "failed", error: `Instagram could not process the video${container.status ? ` (${container.status})` : ""}.` };
    if (container.status_code === "EXPIRED") return { state: "failed", error: "The Reel expired before it was published. Try again." };
    let mediaId = id;
    if (container.status_code === "FINISHED") {
      mediaId = (await post<{ id: string }>(`${graph}/${account.id}/media_publish`,
        { creation_id: id, access_token: account.accessToken }, "Instagram did not publish the Reel.")).id;
    }
    const media = await get<{ permalink?: string }>(`${graph}/${mediaId}`, { fields: "permalink", access_token: account.accessToken }, "")
      .catch(() => ({ permalink: undefined }));
    return { state: "done", url: media.permalink };
  },
};
