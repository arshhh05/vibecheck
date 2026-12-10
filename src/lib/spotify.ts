"use client";

import type { ArtistLite, ListeningStats, ListeningSummary, TrackLite } from "./types";

const SCOPES = ["user-top-read", "user-read-recently-played"].join(" ");
const VERIFIER_KEY = "vc_pkce_verifier";
const TOKEN_KEY = "vc_spotify_token";

export const clientId = process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID ?? "";

export function redirectUri() {
  return `${window.location.origin}/callback`;
}

// ---------- PKCE auth (no client secret needed) ----------

function randomString(len: number) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

async function sha256base64url(input: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

export async function beginLogin() {
  const verifier = randomString(64);
  sessionStorage.setItem(VERIFIER_KEY, verifier);
  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    scope: SCOPES,
    code_challenge_method: "S256",
    code_challenge: await sha256base64url(verifier),
    redirect_uri: redirectUri(),
  });
  window.location.href = `https://accounts.spotify.com/authorize?${params}`;
}

export async function finishLogin(code: string) {
  const verifier = sessionStorage.getItem(VERIFIER_KEY);
  if (!verifier) throw new Error("Login session expired. Please try again.");
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri(),
      client_id: clientId,
      code_verifier: verifier,
    }),
  });
  if (!res.ok) throw new Error(`Spotify token exchange failed (${res.status})`);
  const json = await res.json();
  sessionStorage.removeItem(VERIFIER_KEY);
  sessionStorage.setItem(TOKEN_KEY, json.access_token);
}

export function getToken() {
  return typeof window === "undefined" ? null : sessionStorage.getItem(TOKEN_KEY);
}

export function logout() {
  sessionStorage.removeItem(TOKEN_KEY);
}

// ---------- Data fetching ----------

/* eslint-disable @typescript-eslint/no-explicit-any */
async function api(token: string, path: string): Promise<any | null> {
  const res = await fetch(`https://api.spotify.com/v1${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) {
    logout();
    throw new Error("Your Spotify session expired. Please reconnect.");
  }
  if (!res.ok) return null; // tolerate endpoints that are unavailable to this app
  return res.json();
}

const toArtist = (a: any): ArtistLite => ({
  name: a.name,
  genres: Array.isArray(a.genres) ? a.genres : [],
  popularity: typeof a.popularity === "number" ? a.popularity : null,
});

const toTrack = (t: any): TrackLite => {
  const date: string | undefined = t.album?.release_date;
  const year = date ? parseInt(date.slice(0, 4), 10) : NaN;
  return {
    name: t.name,
    artist: (t.artists ?? []).map((a: any) => a.name).join(", "),
    year: Number.isFinite(year) ? year : null,
    popularity: typeof t.popularity === "number" ? t.popularity : null,
    explicit: !!t.explicit,
  };
};

export async function fetchSummary(token: string): Promise<ListeningSummary> {
  const ranges = ["short_term", "medium_term", "long_term"] as const;
  const [me, recent, ...tops] = await Promise.all([
    api(token, "/me"),
    api(token, "/me/player/recently-played?limit=50"),
    ...ranges.map((r) => api(token, `/me/top/artists?time_range=${r}&limit=50`)),
    ...ranges.map((r) => api(token, `/me/top/tracks?time_range=${r}&limit=50`)),
  ]);
  const artists = tops.slice(0, 3).map((x) => (x?.items ?? []).map(toArtist));
  const tracks = tops.slice(3).map((x) => (x?.items ?? []).map(toTrack));

  if (artists.every((a) => a.length === 0) && tracks.every((t) => t.length === 0)) {
    throw new Error(
      "Spotify returned no top artists or tracks. Listen to some music for a bit (or try the demo)!",
    );
  }

  const playedAt: string[] = (recent?.items ?? []).map((i: any) => i.played_at);

  return buildSummary({
    displayName: me?.display_name ?? null,
    artists: { recent: artists[0], sixMonths: artists[1], allTime: artists[2] },
    tracks: { recent: tracks[0], sixMonths: tracks[1], allTime: tracks[2] },
    playedAt,
  });
}
/* eslint-enable @typescript-eslint/no-explicit-any */

// ---------- Stats ----------

export function buildSummary(input: {
  displayName: string | null;
  artists: ListeningSummary["topArtists"];
  tracks: ListeningSummary["topTracks"];
  playedAt: string[];
}): ListeningSummary {
  const { artists, tracks, playedAt } = input;
  const allArtists = [...artists.recent, ...artists.sixMonths, ...artists.allTime];
  const allTracks = [...tracks.recent, ...tracks.sixMonths, ...tracks.allTime];

  const genreCounts = new Map<string, number>();
  for (const a of allArtists)
    for (const g of a.genres) genreCounts.set(g, (genreCounts.get(g) ?? 0) + 1);
  const topGenres = [...genreCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([genre, count]) => ({ genre, count }));

  const pops = [...allArtists, ...allTracks]
    .map((x) => x.popularity)
    .filter((p): p is number => p !== null);
  const mainstreamScore = pops.length
    ? Math.round(pops.reduce((s, p) => s + p, 0) / pops.length)
    : null;

  const decadeCounts = new Map<string, number>();
  for (const t of allTracks) {
    if (!t.year) continue;
    const d = `${Math.floor(t.year / 10) * 10}s`;
    decadeCounts.set(d, (decadeCounts.get(d) ?? 0) + 1);
  }
  const decades = [...decadeCounts.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([decade, count]) => ({ decade, count }));

  const explicitRatio = allTracks.length
    ? allTracks.filter((t) => t.explicit).length / allTracks.length
    : 0;

  const longNames = new Set(artists.allTime.slice(0, 20).map((a) => a.name));
  const recentTop = artists.recent.slice(0, 20);
  const loyalty = recentTop.length
    ? recentTop.filter((a) => longNames.has(a.name)).length / recentTop.length
    : 0;

  const mid = tracks.sixMonths.length ? tracks.sixMonths : allTracks;
  const artistDiversity = mid.length
    ? new Set(mid.map((t) => t.artist)).size / mid.length
    : 0;

  let listeningClock: number[] | null = null;
  if (playedAt.length) {
    listeningClock = new Array(24).fill(0);
    for (const ts of playedAt) listeningClock[new Date(ts).getHours()]++;
  }

  const trim = <T,>(xs: T[], n: number) => xs.slice(0, n);
  return {
    displayName: input.displayName,
    topArtists: {
      recent: trim(artists.recent, 15),
      sixMonths: trim(artists.sixMonths, 20),
      allTime: trim(artists.allTime, 20),
    },
    topTracks: {
      recent: trim(tracks.recent, 15),
      sixMonths: trim(tracks.sixMonths, 20),
      allTime: trim(tracks.allTime, 20),
    },
    stats: {
      topGenres,
      mainstreamScore,
      decades,
      explicitRatio,
      loyalty,
      artistDiversity,
      listeningClock,
      recentPlays: playedAt.length,
    },
  };
}

export type { ListeningStats };
