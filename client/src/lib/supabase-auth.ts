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
