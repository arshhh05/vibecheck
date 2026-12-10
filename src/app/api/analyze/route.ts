import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { ListeningSummary } from "@/lib/types";

export const maxDuration = 120;

const client = new Anthropic(); // reads ANTHROPIC_API_KEY

const ProfileSchema = z.object({
  archetype: z.string().describe("A catchy 2-4 word title, e.g. 'The Midnight Romantic'"),
  emoji: z.string().describe("One emoji that captures the vibe"),
  tagline: z.string().describe("One witty sentence, under 120 characters"),
  reading: z
    .string()
    .describe("The personality read: 2 short paragraphs, second person, separated by a blank line"),
  traits: z
    .array(
      z.object({
        name: z.string().describe("Trait name, e.g. 'Nostalgia', 'Emotional depth'"),
        score: z.number().int().describe("0-100"),
        blurb: z.string().describe("One sentence citing the data behind the score"),
      }),
    )
    .describe("Exactly 5 traits"),
  green_flags: z.array(z.string()).describe("3 short, funny green flags"),
  red_flags: z.array(z.string()).describe("3 short, affectionate roast-style red flags"),
  music_era: z.string().describe("Which era/decade their taste lives in and why, 1-2 sentences"),
  natural_habitat: z.string().describe("Where this listener is most likely found, 1 sentence"),
  main_character_moment: z
    .string()
    .describe("A cinematic scene with one of their actual songs, 1-2 sentences"),
  compatibility: z.string().describe("The kind of person they'd vibe with, 1-2 sentences"),
  recommendations: z
    .array(z.object({ artist: z.string(), why: z.string() }))
    .describe("3 artists NOT in their data that they'd probably love"),
});

const SYSTEM = `You are VibeCheck, a sharp, funny, warm music-taste reader. You get a summary of one person's own Spotify listening and write a personality reading of them, like a horoscope that is actually grounded in data.

Rules:
- Ground every claim in the data: name specific artists, songs, genres, decades, listening hours, the mainstream score, loyalty and diversity numbers. Specific beats generic.
- Tone: playful, perceptive, a little roast-y but never mean. Second person ("you").
- Notice contrasts and shifts (e.g. all-time vs. recent taste, late-night vs. daytime, niche vs. mainstream).
- Stay on taste and vibe. Do not guess at sensitive things such as health, mental health, sexuality, religion, politics, ethnicity or age.
- If a field is missing (null genres or popularity, no listening clock), work around it and do not mention that the data was missing.
- Keep it tight: each string short enough to fit on a shareable card.`;

export async function POST(req: Request) {
  let summary: ListeningSummary;
  try {
    summary = await req.json();
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }
  if (!summary?.topArtists || !summary?.stats) {
    return Response.json({ error: "Missing listening summary" }, { status: 400 });
  }

  try {
    const response = await client.beta.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: betaZodOutputFormat(ProfileSchema) },
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: `Here is my listening data as JSON. Read me.\n\n${JSON.stringify(summary)}`,
        },
      ],
    });

    if (response.stop_reason === "refusal") {
      return Response.json(
        { error: "The reader couldn't produce a profile for this data. Try again." },
        { status: 422 },
      );
    }
    if (!response.parsed_output) {
      return Response.json({ error: "Couldn't parse the profile. Try again." }, { status: 502 });
    }
    return Response.json({ profile: response.parsed_output });
  } catch (err) {
    if (err instanceof Anthropic.CredentialsError || err instanceof Anthropic.AuthenticationError) {
      return Response.json(
        { error: "Server is missing a valid ANTHROPIC_API_KEY." },
        { status: 500 },
      );
    }
    if (err instanceof Anthropic.RateLimitError) {
      return Response.json({ error: "Too many readings right now. Try again in a minute." }, { status: 429 });
    }
    if (err instanceof Anthropic.APIError) {
      console.error("Claude API error", err.status, err.message);
      return Response.json({ error: "The vibe reader is having a moment. Try again." }, { status: 502 });
    }
    console.error(err);
    return Response.json({ error: "Unexpected error" }, { status: 500 });
  }
}
