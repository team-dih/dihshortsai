"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getAuthClient, goAfterAuth } from "@/lib/supabase-auth";

export default function AuthCallback() {
  const router = useRouter();
  const started = useRef(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const finish = async () => {
      try {
        const code = new URLSearchParams(window.location.search).get("code");
        if (!code) throw new Error("Missing authorization code");
        const { data, error } = await getAuthClient().exchangeCodeForSession(code);
        if (error || !data.session) throw new Error("Could not complete authorization");
        goAfterAuth(router);
      } catch {
        setFailed(true);
      }
    };
    void finish();
  }, [router]);

  return (
    <main className="m-auto max-w-sm px-6 text-center">
      {failed ? (
        <>
          <h1 className="text-2xl font-medium">Google sign-in couldn’t finish</h1>
          <Link href="/login" className="mt-4 inline-block underline underline-offset-4">Back to log in</Link>
        </>
      ) : <p role="status">Finishing sign-in…</p>}
    </main>
  );
}
