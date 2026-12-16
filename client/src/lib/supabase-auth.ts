"use client";

import { AuthClient } from "@supabase/auth-js";

export const authConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);
export const googleAuthEnabled = process.env.NEXT_PUBLIC_SUPABASE_GOOGLE_AUTH === "true";

let client: InstanceType<typeof AuthClient> | undefined;

export function getAuthClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Account access is unavailable until Supabase is configured.");

  return client ??= new AuthClient({
    url: new URL("/auth/v1", url).href,
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    storageKey: `sb-${new URL(url).hostname}-auth-token`,
    flowType: "pkce",
    detectSessionInUrl: false,
  });
}

/** fetch() to this app's API with the signed-in user's access token. */
export async function authFetch(path: string, init?: RequestInit) {
  const { data } = await getAuthClient().getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Not signed in.");
  return fetch(path, { ...init, headers: { ...init?.headers, Authorization: `Bearer ${token}` } });
}

const afterAuthKey = "cliploom:after-auth";

/** Remembers a page to return to once the user has logged in (survives the Google redirect). */
export function returnAfterAuth(path: string) {
  sessionStorage.setItem(afterAuthKey, path);
}

/**
 * Where to go after logging in. A remembered page is opened with a full page load: checkout
 * needs response headers that a client-side navigation would not pick up.
 */
export function goAfterAuth(router: { replace: (href: string) => void }) {
  const path = sessionStorage.getItem(afterAuthKey);
  sessionStorage.removeItem(afterAuthKey);
  if (path?.startsWith("/") && !path.startsWith("//")) window.location.assign(path);
  else router.replace("/dashboard");
}
