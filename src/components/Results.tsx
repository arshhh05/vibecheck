"use client";

import { useRef, useState } from "react";
import { toPng } from "html-to-image";
import type { ListeningSummary, Profile } from "@/lib/types";

export default function Results({
  summary,
  profile,
  demo,
  onReset,
}: {
  summary: ListeningSummary;
  profile: Profile;
  demo: boolean;
  onReset: () => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState(false);
  const { stats } = summary;

  async function download() {
    if (!cardRef.current) return;
    setSaving(true);
    try {
      const url = await toPng(cardRef.current, { pixelRatio: 2, cacheBust: true });
      const a = document.createElement("a");
      a.href = url;
      a.download = `vibecheck-${profile.archetype.toLowerCase().replace(/\W+/g, "-")}.png`;
      a.click();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="relative z-10 w-full max-w-5xl space-y-10 fade-in">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm uppercase tracking-[0.2em] text-white/50">
          VibeCheck {demo && "· demo listener"}
        </span>
        <div className="flex gap-2">
          <button onClick={download} disabled={saving} className="btn">
            {saving ? "Saving…" : "Download card"}
          </button>
          <button onClick={onReset} className="btn">
            Start over
          </button>
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,420px)_1fr]">
        {/* Shareable card */}
        <div
          ref={cardRef}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#2a0f3a] via-[#15122b] to-[#062a22] p-8 shadow-2xl ring-1 ring-white/10"
        >
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-fuchsia-500/30 blur-3xl" />
          <div className="absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-emerald-400/20 blur-3xl" />
          <div className="relative">
            <p className="text-xs uppercase tracking-[0.25em] text-white/50">
              {summary.displayName ? `${summary.displayName} is` : "You are"}
            </p>
            <div className="mt-3 text-6xl">{profile.emoji}</div>
            <h2 className="mt-3 text-4xl font-semibold leading-tight tracking-tight">
              {profile.archetype}
            </h2>
            <p className="mt-3 text-white/75">{profile.tagline}</p>

            <div className="mt-7 space-y-3">
              {profile.traits.slice(0, 5).map((t) => (
                <div key={t.name}>
                  <div className="flex justify-between text-sm">
                    <span className="text-white/85">{t.name}</span>
                    <span className="tabular-nums text-white/50">{clamp(t.score)}</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-fuchsia-400 to-emerald-300"
                      style={{ width: `${clamp(t.score)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-7">
              <p className="text-xs uppercase tracking-[0.2em] text-white/40">On repeat</p>
              <p className="mt-1.5 text-sm text-white/80">
                {summary.topArtists.recent
                  .concat(summary.topArtists.allTime)
                  .map((a) => a.name)
                  .filter((n, i, arr) => arr.indexOf(n) === i)
                  .slice(0, 5)
                  .join(" · ")}
              </p>
            </div>
            <p className="mt-8 text-[10px] uppercase tracking-[0.3em] text-white/30">vibecheck</p>
          </div>
        </div>

        {/* Reading */}
        <div className="space-y-6">
          <Panel title="Your reading">
            {profile.reading.split(/\n\s*\n/).map((p, i) => (
              <p key={i} className="leading-relaxed text-white/80 [&:not(:first-child)]:mt-3">
                {p}
              </p>
            ))}
          </Panel>
          <div className="grid gap-6 sm:grid-cols-2">
            <Panel title="Green flags 🟢">
              <List items={profile.green_flags} />
            </Panel>
            <Panel title="Red flags 🚩">
              <List items={profile.red_flags} />
            </Panel>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <Panel title="Main character moment">
              <p className="text-white/80">{profile.main_character_moment}</p>
            </Panel>
            <Panel title="Natural habitat">
              <p className="text-white/80">{profile.natural_habitat}</p>
            </Panel>
            <Panel title="Your era">
              <p className="text-white/80">{profile.music_era}</p>
            </Panel>
            <Panel title="You'd vibe with">
              <p className="text-white/80">{profile.compatibility}</p>
            </Panel>
          </div>
        </div>
      </div>

      {/* Stats */}
      <section className="grid gap-6 md:grid-cols-3">
        <Panel title="Mainstream meter">
          {stats.mainstreamScore !== null ? (
            <>
              <p className="text-4xl font-semibold tabular-nums">{stats.mainstreamScore}</p>
              <div className="mt-3 h-2 rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-300 to-fuchsia-400"
                  style={{ width: `${stats.mainstreamScore}%` }}
                />
              </div>
              <div className="mt-1.5 flex justify-between text-xs text-white/40">
                <span>underground</span>
                <span>top 40</span>
              </div>
            </>
          ) : (
            <p className="text-white/50">Not available for this account.</p>
          )}
          <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
            <Stat label="loyalty" value={pct(stats.loyalty)} />
            <Stat label="variety" value={pct(stats.artistDiversity)} />
            <Stat label="explicit" value={pct(stats.explicitRatio)} />
          </dl>
        </Panel>

        <Panel title="Eras">
          <Bars data={stats.decades.map((d) => ({ label: d.decade, value: d.count }))} />
        </Panel>

        <Panel title="Listening clock">
          {stats.listeningClock ? (
            <Clock hours={stats.listeningClock} />
          ) : (
            <p className="text-white/50">No recent plays found.</p>
          )}
        </Panel>
      </section>

      <section className="grid gap-6 md:grid-cols-3">
        <Panel title="Top genres">
          {stats.topGenres.length ? (
            <div className="flex flex-wrap gap-2">
              {stats.topGenres.map((g) => (
                <span key={g.genre} className="rounded-full bg-white/10 px-3 py-1 text-sm">
                  {g.genre}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-white/50">Spotify didn&apos;t share genres for your artists.</p>
          )}
        </Panel>
        <Panel title="Lately vs. all time">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <ol className="space-y-1 text-white/80">
              <li className="text-xs uppercase tracking-wider text-white/40">Lately</li>
              {summary.topArtists.recent.slice(0, 6).map((a) => (
                <li key={a.name} className="truncate">{a.name}</li>
              ))}
            </ol>
            <ol className="space-y-1 text-white/80">
              <li className="text-xs uppercase tracking-wider text-white/40">All time</li>
              {summary.topArtists.allTime.slice(0, 6).map((a) => (
                <li key={a.name} className="truncate">{a.name}</li>
              ))}
            </ol>
          </div>
        </Panel>
        <Panel title="You might love">
          <ul className="space-y-3">
            {profile.recommendations.map((r) => (
              <li key={r.artist}>
                <p className="font-medium">{r.artist}</p>
                <p className="text-sm text-white/60">{r.why}</p>
              </li>
            ))}
          </ul>
        </Panel>
      </section>
    </div>
  );
}

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
const pct = (n: number) => `${Math.round(n * 100)}%`;

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur">
      <h3 className="mb-3 text-xs uppercase tracking-[0.2em] text-white/45">{title}</h3>
      {children}
    </div>
  );
}

function List({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2 text-white/80">
      {items.map((x) => (
        <li key={x}>{x}</li>
      ))}
    </ul>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white/5 py-2">
      <dd className="font-semibold tabular-nums">{value}</dd>
      <dt className="text-[11px] text-white/45">{label}</dt>
    </div>
  );
}

function Bars({ data }: { data: { label: string; value: number }[] }) {
  if (!data.length) return <p className="text-white/50">No release dates found.</p>;
  const max = Math.max(...data.map((d) => d.value));
  return (
    <div className="flex items-end gap-2">
      {data.map((d) => (
        <div key={d.label} className="flex flex-1 flex-col items-center gap-1.5">
          <div className="relative h-32 w-full">
            <div
              className="absolute bottom-0 w-full rounded-t-md bg-gradient-to-t from-fuchsia-500/70 to-emerald-300/80"
              style={{ height: `${(d.value / max) * 100}%` }}
              title={`${d.value} tracks`}
            />
          </div>
          <span className="text-[11px] text-white/50">{d.label.replace(/^(19|20)/, "'")}</span>
        </div>
      ))}
    </div>
  );
}

// 24-hour radial chart of recent plays.
function Clock({ hours }: { hours: number[] }) {
  const max = Math.max(1, ...hours);
  const size = 176;
  const c = size / 2;
  const inner = 40;
  const outer = 84;
  const peak = hours.indexOf(Math.max(...hours));
  return (
    <div className="flex items-center gap-4">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
        <circle cx={c} cy={c} r={inner} fill="none" stroke="rgba(255,255,255,0.1)" />
        {hours.map((v, h) => {
          const angle = (h / 24) * Math.PI * 2 - Math.PI / 2;
          const len = inner + 2 + ((outer - inner) * v) / max;
          return (
            <line
              key={h}
              x1={c + Math.cos(angle) * (inner + 2)}
              y1={c + Math.sin(angle) * (inner + 2)}
              x2={c + Math.cos(angle) * len}
              y2={c + Math.sin(angle) * len}
              stroke={h >= 21 || h < 5 ? "#e879f9" : "#6ee7b7"}
              strokeWidth={5}
              strokeLinecap="round"
              opacity={v ? 0.9 : 0.15}
            />
          );
        })}
        {["12a", "6a", "12p", "6p"].map((l, i) => {
          const angle = (i / 4) * Math.PI * 2 - Math.PI / 2;
          return (
            <text
              key={l}
              x={c + Math.cos(angle) * 27}
              y={c + Math.sin(angle) * 27 + 3}
              textAnchor="middle"
              fontSize="9"
              fill="rgba(255,255,255,0.45)"
            >
              {l}
            </text>
          );
        })}
      </svg>
      <p className="text-sm text-white/60">
        Peak hour:{" "}
        <span className="font-medium text-white">
          {((peak + 11) % 12) + 1}
          {peak < 12 ? "am" : "pm"}
        </span>
        <br />
        <span className="text-xs">from your last {hours.reduce((s, x) => s + x, 0)} plays</span>
      </p>
    </div>
  );
}
