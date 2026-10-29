import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { noteContentSchema, notesRequestSchema } from "@/lib/notes";
import {
  getNoteRecord,
  notesInstructions,
  preparedNoteContent,
} from "@/lib/notes-grounding";

export const runtime = "nodejs";
export const maxDuration = 60;
const attempts = new Map<string, { count: number; until: number }>();
const MAX_BYTES = 100_000;
const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
export async function GET() {
  return json({ mode: process.env.OPENAI_API_KEY?.trim() ? "live" : "demo" });
}
export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin)
    return json({ error: "Generate notes from this website." }, 403);
  if (Number(request.headers.get("content-length") || 0) > MAX_BYTES)
    return json({ error: "Choose a shorter conversation." }, 413);
  const now = Date.now();
  for (const [key, entry] of attempts)
    if (entry.until <= now) attempts.delete(key);
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const entry = attempts.get(ip);
  if ((!entry && attempts.size >= 5000) || (entry && entry.count >= 6))
    return json(
      { error: "Please wait a minute before generating another set." },
      429,
    );
  attempts.set(
    ip,
    entry
      ? { ...entry, count: entry.count + 1 }
      : { count: 1, until: now + 60_000 },
  );
  let body: unknown;
  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw, "utf8") > MAX_BYTES)
      return json({ error: "Choose a shorter conversation." }, 413);
    body = JSON.parse(raw);
  } catch {
    return json({ error: "Send a valid notes request." }, 400);
  }
  const parsed = notesRequestSchema.safeParse(body);
  if (!parsed.success)
    return json(
      { error: "Select up to four valid topics and three conversations." },
      400,
    );
  const data = parsed.data;
  const sources = data.topicIds.flatMap((id) =>
    getNoteRecord(id).sources.map(({ id, label, href }) => ({
      id,
      label,
      href,
    })),
  );
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey)
    return json({ content: preparedNoteContent(data), sources, mode: "demo" });
  try {
    const client = new OpenAI({ apiKey, timeout: 45_000, maxRetries: 0 });
    const response = await client.responses.create(
      {
        model: process.env.OPENAI_MODEL || "gpt-5-mini",
        instructions: notesInstructions(data),
        store: false,
        max_output_tokens: 5000,
        input: [
          {
            role: "user",
            content: JSON.stringify({
              focus: data.focus,
              conversations: data.conversations,
            }),
          },
        ],
        text: { format: zodTextFormat(noteContentSchema, "learning_notes") },
      },
      { signal: request.signal },
    );
    if (response.status !== "completed" || !response.output_text)
      throw new Error("Incomplete notes");
    const content = noteContentSchema.parse(JSON.parse(response.output_text));
    const allowed = new Set(sources.map((source) => source.id));
    if (
      content.slides.some((slide) =>
        slide.sourceIds.some((id) => !allowed.has(id)),
      )
    )
      throw new Error("Unsupported citation");
    return json({ content, sources, mode: "live" });
  } catch (error) {
    // No credentials, transcripts or raw SDK errors are logged or returned.
    const status = error instanceof OpenAI.APIError ? error.status : undefined;
    return json(
      {
        error:
          status === 429
            ? "The AI service is busy or out of quota. Your selection is kept. Please try again later."
            : "The AI notes could not be completed. Your selection is kept. Check the server’s OpenAI setup or try again.",
      },
      status === 429 ? 503 : 502,
    );
  }
}
