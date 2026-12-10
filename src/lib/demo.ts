"use client";

import { buildSummary } from "./spotify";
import type { ArtistLite, TrackLite } from "./types";

// A made-up listener so the app can be tried without a Spotify login.
const a = (name: string, genres: string[], popularity: number): ArtistLite => ({
  name,
  genres,
  popularity,
});
const t = (
  name: string,
  artist: string,
  year: number,
  popularity: number,
  explicit = false,
): TrackLite => ({ name, artist, year, popularity, explicit });

const recentArtists = [
  a("Phoebe Bridgers", ["indie folk", "sad indie"], 78),
  a("Fleetwood Mac", ["soft rock", "classic rock"], 85),
  a("Japanese Breakfast", ["indie pop", "dream pop"], 66),
  a("Bon Iver", ["indie folk", "chamber pop"], 76),
  a("Frank Ocean", ["alternative r&b", "neo soul"], 88),
  a("Big Thief", ["indie folk", "indie rock"], 64),
  a("Radiohead", ["alternative rock", "art rock"], 82),
  a("Mitski", ["indie rock", "art pop"], 84),
  a("Khruangbin", ["psychedelic soul", "funk"], 70),
  a("Arctic Monkeys", ["indie rock", "garage rock"], 86),
];
const longArtists = [
  a("Radiohead", ["alternative rock", "art rock"], 82),
  a("Fleetwood Mac", ["soft rock", "classic rock"], 85),
  a("Frank Ocean", ["alternative r&b", "neo soul"], 88),
  a("The Strokes", ["garage rock", "indie rock"], 77),
  a("Bon Iver", ["indie folk", "chamber pop"], 76),
  a("Talking Heads", ["new wave", "art punk"], 72),
  a("Mitski", ["indie rock", "art pop"], 84),
  a("Kendrick Lamar", ["hip hop", "conscious hip hop"], 91),
  a("Cocteau Twins", ["dream pop", "ethereal wave"], 62),
  a("Phoebe Bridgers", ["indie folk", "sad indie"], 78),
];
const recentTracks = [
  t("Motion Sickness", "Phoebe Bridgers", 2017, 72),
  t("Dreams", "Fleetwood Mac", 1977, 86),
  t("Be Sweet", "Japanese Breakfast", 2021, 61),
  t("Holocene", "Bon Iver", 2011, 74),
  t("Pink + White", "Frank Ocean", 2016, 84, true),
  t("Not", "Big Thief", 2020, 55),
  t("Weird Fishes/Arpeggi", "Radiohead", 2007, 78),
  t("Nobody", "Mitski", 2018, 80),
  t("Time (You and I)", "Khruangbin", 2020, 63),
  t("505", "Arctic Monkeys", 2007, 88),
];
const longTracks = [
  t("Reckoner", "Radiohead", 2007, 74),
  t("Landslide", "Fleetwood Mac", 1975, 83),
  t("Nights", "Frank Ocean", 2016, 85, true),
  t("Someday", "The Strokes", 2001, 71),
  t("Skinny Love", "Bon Iver", 2008, 77),
  t("This Must Be the Place", "Talking Heads", 1983, 73),
  t("Washing Machine Heart", "Mitski", 2018, 82),
  t("Money Trees", "Kendrick Lamar", 2012, 86, true),
  t("Heaven or Las Vegas", "Cocteau Twins", 1990, 60),
  t("Kyoto", "Phoebe Bridgers", 2020, 73, true),
];

export function demoSummary() {
  // Mostly late-night listening.
  const now = new Date();
  const hours = [23, 23, 0, 0, 0, 1, 1, 1, 1, 2, 2, 22, 22, 21, 8, 9, 13, 17, 18, 23, 0, 1, 2, 3, 1];
  const playedAt = hours.map((h, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (i % 5));
    d.setHours(h, (i * 7) % 60);
    return d.toISOString();
  });
  return buildSummary({
    displayName: "Demo Listener",
    artists: { recent: recentArtists, sixMonths: [...recentArtists].reverse(), allTime: longArtists },
    tracks: { recent: recentTracks, sixMonths: [...longTracks.slice(0, 5), ...recentTracks.slice(5)], allTime: longTracks },
    playedAt,
  });
}
