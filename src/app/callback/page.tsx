"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { finishLogin } from "@/lib/spotify";

export default function Callback() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return; // the auth code is single-use; avoid double effects in dev
    ran.current = true;
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const err = params.get("error");
    if (err || !code) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setError(err === "access_denied" ? "You declined the Spotify login." : "Missing login code.");
      return;
    }
    finishLogin(code)
      .then(() => router.replace("/?go=1"))
      .catch((e: Error) => setError(e.message));
  }, [router]);

  return (
    <main className="flex flex-1 items-center justify-center p-8 text-center">
      {error ? (
        <div className="space-y-4">
          <p className="text-red-300">{error}</p>
          <Link href="/" className="underline text-white/70">
            Back home
          </Link>
        </div>
      ) : (
        <p className="animate-pulse text-white/70">Connecting to Spotify…</p>
      )}
    </main>
  );
}
