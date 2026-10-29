import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import {
  assistantAnswerSchema,
  assistantRequestSchema,
  assistantSafetyIssue,
} from "@/lib/assistant";
import {
  assistantDemoAnswer,
  assistantInstructions,
  retrieveAssistantRecords,
} from "@/lib/assistant-guide";
import { getAssistantEntry } from "@/content/assistant";
export const runtime = "nodejs";
export const maxDuration = 60;
const attempts = new Map<string, { count: number; until: number }>();
const MAX_BYTES = 22_000;
const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
export async function GET() {
  return json({ mode: process.env.OPENAI_API_KEY?.trim() ? "live" : "demo" });
}
export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin)
    return json({ error: "Ask from this website." }, 403);
  if (Number(request.headers.get("content-length") || 0) > MAX_BYTES)
    return json({ error: "Please send a shorter question." }, 413);
  const now = Date.now();
  for (const [key, item] of attempts)
    if (item.until <= now) attempts.delete(key);
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const entry = attempts.get(ip);
  if ((!entry && attempts.size >= 5000) || (entry && entry.count >= 12))
    return json(
      { error: "Please pause for a minute before asking again." },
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
      return json({ error: "Please send a shorter question." }, 413);
    body = JSON.parse(raw);
  } catch {
    return json({ error: "Send a valid question." }, 400);
  }
  const parsed = assistantRequestSchema.safeParse(body);
  if (!parsed.success)
    return json({ error: "Ask a question of up to 1000 characters." }, 400);
  const { message, history } = parsed.data;
  if (assistantSafetyIssue(message))
    return json(
      {
        error:
          "Let’s keep this a learning space. I can discuss history critically, but not harmful instructions, extremist praise, private details or present-day voting advice.",
      },
      400,
    );
  const selected = retrieveAssistantRecords(message, history);
  const allSources = selected.flatMap((record) => record.sources);
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    const answer = assistantAnswerSchema.parse(
      assistantDemoAnswer(message, history),
    );
    return json({
      answer,
      sources: allSources
        .filter((s) => answer.sourceIds.includes(s.id))
        .map(({ id, label, href }) => ({ id, label, href })),
      mode: "demo",
    });
  }
  try {
    const client = new OpenAI({ apiKey, timeout: 40_000, maxRetries: 0 });
    const response = await client.responses.create(
      {
        model: process.env.OPENAI_MODEL || "gpt-5-mini",
        store: false,
        max_output_tokens: 2500,
        instructions: assistantInstructions(selected),
        input: [...history, { role: "user" as const, content: message }],
        text: {
          format: zodTextFormat(assistantAnswerSchema, "learning_assistant"),
        },
      },
      { signal: request.signal },
    );
    if (response.status !== "completed" || !response.output_text)
      throw Error("Incomplete answer");
    const answer = assistantAnswerSchema.parse(
      JSON.parse(response.output_text),
    );
    const allowed = new Set(selected.map((record) => record.topic.id));
    if (
      (answer.scope === "collection" && !answer.sourceIds.length) ||
      answer.sourceIds.some((id) => !allSources.some((s) => s.id === id)) ||
      answer.suggestions.some(
        (s) =>
          !getAssistantEntry(s.id) ||
          (!s.id.startsWith("space:") && !allowed.has(s.id)),
      )
    )
      throw Error("Unsupported source or destination");
    return json({
      answer,
      sources: allSources
        .filter((s) => answer.sourceIds.includes(s.id))
        .map(({ id, label, href }) => ({ id, label, href })),
      mode: "live",
    });
  } catch (error) {
    // Never expose secrets, transcripts, instructions or raw upstream errors.
    const status = error instanceof OpenAI.APIError ? error.status : undefined;
    return json(
      {
        error:
          status === 429
            ? "The AI service is busy or has no available quota. Your question is kept; please try again later."
            : "The assistant couldn’t finish. Your question is kept. Try again, or check the server’s OpenAI setup.",
      },
      status === 429 ? 503 : 502,
    );
  }
}
