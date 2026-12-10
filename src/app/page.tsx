"use client";

import { useCallback, useEffect, useState } from "react";
import { beginLogin, clientId, fetchSummary, getToken, logout } from "@/lib/spotify";
import { demoSummary } from "@/lib/demo";
import type { ListeningSummary, Profile } from "@/lib/types";
import Results from "@/components/Results";

type Phase =
  | { kind: "idle" }
  | { kind: "loading"; step: string }
  | { kind: "done"; summary: ListeningSummary; profile: Profile; demo: boolean }
  | { kind: "error"; message: string };

const READING_LINES = [
  "Counting your 2am repeats…",
  "Judging your guilty pleasures (lovingly)…",
  "Cross-referencing your sad-song index…",
  "Consulting the vinyl oracle…",
  "Measuring how mainstream you really are…",
];

export default function Home() {
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });

  const run = useCallback(async (demo: boolean) => {
    try {
      let summary: ListeningSummary;
      if (demo) {
        summary = demoSummary();
      } else {
        const token = getToken();
        if (!token) return beginLogin();
        setPhase({ kind: "loading", step: "Pulling your top artists & tracks…" });
        summary = await fetchSummary(token);
      }
      setPhase({ kind: "loading", step: READING_LINES[0] });
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(summary),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Something went wrong");
      setPhase({ kind: "done", summary, profile: json.profile, demo });
    } catch (e) {
      setPhase({ kind: "error", message: (e as Error).message });
    }
  }, []);

  // Coming back from /callback: start automatically.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("go") && getToken()) {
      window.history.replaceState(null, "", "/");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      run(false);
    }
  }, [run]);

  // Rotate the fun loading lines while Claude is reading.
  useEffect(() => {
    if (phase.kind !== "loading" || !READING_LINES.includes(phase.step)) return;
    const id = setInterval(() => {
      setPhase((p) =>
        p.kind === "loading"
          ? { kind: "loading", step: READING_LINES[(READING_LINES.indexOf(p.step) + 1) % READING_LINES.length] }
          : p,
      );
    }, 2600);
    return () => clearInterval(id);
  }, [phase]);

  return (
    <main className="relative flex flex-1 flex-col items-center overflow-hidden px-5 py-12">
      <div className="blob bg-fuchsia-600/40 -left-40 -top-40" />
      <div className="blob bg-emerald-500/30 -right-40 top-60" />

      {phase.kind === "done" ? (
        <Results
          summary={phase.summary}
          profile={phase.profile}
          demo={phase.demo}
          onReset={() => {
            if (!phase.demo) logout();
            setPhase({ kind: "idle" });
          }}
        />
      ) : (
        <section className="relative z-10 mt-[10vh] flex max-w-xl flex-col items-center text-center">
          <span className="mb-6 rounded-full border border-white/15 px-3 py-1 text-xs uppercase tracking-[0.2em] text-white/60">
            VibeCheck
          </span>
          <h1 className="text-5xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
            What does your music
            <br />
            <span className="bg-gradient-to-r from-fuchsia-400 via-pink-300 to-emerald-300 bg-clip-text text-transparent">
              say about you?
            </span>
          </h1>
          <p className="mt-6 text-lg text-white/60">
            Connect Spotify and get a personality reading built from your top artists, tracks,
            eras and late-night listening habits. Brutally specific. Mostly kind.
          </p>

          {phase.kind === "loading" ? (
            <div className="mt-12 flex flex-col items-center gap-4">
              <Equalizer />
              <p className="text-white/70">{phase.step}</p>
            </div>
          ) : (
            <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row">
              <button
                onClick={() => run(false)}
                disabled={!clientId}
                className="rounded-full bg-[#1DB954] px-7 py-3.5 font-semibold text-black transition hover:scale-[1.03] hover:bg-[#1ed760] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Connect Spotify
              </button>
              <button
                onClick={() => run(true)}
                className="rounded-full border border-white/20 px-7 py-3.5 font-medium text-white/80 transition hover:bg-white/10"
              >
                Try a demo listener
              </button>
            </div>
          )}

          {!clientId && phase.kind === "idle" && (
            <p className="mt-4 text-sm text-amber-300/80">
              Set NEXT_PUBLIC_SPOTIFY_CLIENT_ID in .env.local to enable Spotify login.
            </p>
          )}
          {phase.kind === "error" && <p className="mt-6 text-red-300">{phase.message}</p>}

          <p className="mt-16 max-w-sm text-xs text-white/40">
            Read-only access to your top items and recently played. Your data is used only to
            generate this reading and isn&apos;t stored.
          </p>
        </section>
      )}
    </main>
  );
}

function Equalizer() {
  return (
    <div className="flex h-10 items-end gap-1.5">
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className="eq-bar w-2 rounded-full bg-gradient-to-t from-fuchsia-500 to-emerald-300"
          style={{ animationDelay: `${i * 0.12}s` }}
        />
      ))}
    </div>
  );
}
