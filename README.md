# VibeCheck 🎧

**What does your music say about you?** Connect Spotify and get a playful, data-grounded personality reading from your top artists, tracks, eras and listening hours, written by Claude. It includes a downloadable share card.

## How it works

1. **Spotify login (PKCE).** This runs in the browser with no client secret. It asks only for the `user-top-read` and `user-read-recently-played` scopes (read-only).
2. **Crunching in the browser.** The app pulls your top artists and tracks over 4 weeks, 6 months and all time, plus your last 50 plays. It turns them into a compact summary: top genres, a "mainstream" score, release decades, loyalty (all-time vs. recent overlap), artist variety, explicit ratio and a 24-hour listening clock.
3. **The reading.** `POST /api/analyze` sends the summary to Claude (`claude-opus-5-5`) using structured outputs. Claude returns an archetype, tagline, reading, 5 scored traits, green and red flags, a "main character moment" and 3 artist recommendations.
4. Nothing is stored. The Spotify token lives in `sessionStorage`.

There's also a **"Try a demo listener"** button that runs a made-up profile, so you can test the app without Spotify.

## Setup

```bash
npm install
cp .env.example .env.local
```

### 1. Spotify Client ID
1. Go to https://developer.spotify.com/dashboard and create an app. Choose the **Web API** option.
2. Add this Redirect URI: `http://127.0.0.1:3000/callback`. Spotify doesn't accept `localhost`, so open the app at `127.0.0.1`.
3. Copy the **Client ID** into `NEXT_PUBLIC_SPOTIFY_CLIENT_ID`.
4. New Spotify apps start in *Development mode*. Under **User Management**, add the Spotify account email of every person who should be able to log in.

### 2. Claude API key
Create a key at https://platform.claude.com and put it in `ANTHROPIC_API_KEY`.

### 3. Run
```bash
npm run dev
# open http://127.0.0.1:3000
```

## Notes
- Spotify has restricted some Web API fields for new apps (for example, audio features). The app handles missing `genres` or `popularity` and works with whatever data comes back.
- The model is told to stick to taste and vibe and not to guess at sensitive traits.
- Refusal fallback is enabled (`fallbacks: "default"`). If the main model declines, the API retries the request on a fallback model.

## Ideas for v2
- Upload a Spotify "Extended streaming history" export for years of data (skips, binges, seasonal patterns)
- Friend compatibility: compare two readings
- Generate a "soundtrack of your personality" playlist
