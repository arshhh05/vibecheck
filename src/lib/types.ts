// Compact, model-friendly summary of someone's listening. Built in the browser
// from Spotify data (or demo data) and sent to /api/analyze.
export interface ListeningSummary {
  displayName: string | null;
  topArtists: {
    recent: ArtistLite[]; // ~last 4 weeks
    sixMonths: ArtistLite[];
    allTime: ArtistLite[];
  };
  topTracks: {
    recent: TrackLite[];
    sixMonths: TrackLite[];
    allTime: TrackLite[];
  };
  stats: ListeningStats;
}

export interface ArtistLite {
  name: string;
  genres: string[];
  popularity: number | null; // 0-100, may be missing
}

export interface TrackLite {
  name: string;
  artist: string;
  year: number | null;
  popularity: number | null;
  explicit: boolean;
}

export interface ListeningStats {
  topGenres: { genre: string; count: number }[];
  mainstreamScore: number | null; // avg popularity 0-100
  decades: { decade: string; count: number }[];
  explicitRatio: number; // 0-1
  loyalty: number; // 0-1 overlap of all-time vs recent top artists
  artistDiversity: number; // unique artists / tracks in 6-month top tracks
  listeningClock: number[] | null; // 24 buckets, recent plays by local hour
  recentPlays: number;
}

export interface Trait {
  name: string;
  score: number;
  blurb: string;
}

export interface Profile {
  archetype: string;
  emoji: string;
  tagline: string;
  reading: string;
  traits: Trait[];
  green_flags: string[];
  red_flags: string[];
  music_era: string;
  natural_habitat: string;
  main_character_moment: string;
  compatibility: string;
  recommendations: { artist: string; why: string }[];
}
