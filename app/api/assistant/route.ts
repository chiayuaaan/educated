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
import { z } from "zod";
import { assistantEntries } from "@/content/assistant";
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
  const model = process.env.OPENAI_MODEL?.trim() || "gpt-5.4-mini";
  function failure(reason: string, error: string, status?: number) {
    // Do not log prompts, responses, credentials or raw provider errors.
    console.warn("Learning assistant failed", { reason, status });
    return json({ error }, status === 429 ? 503 : 502);
  }
  try {
    const destinations = assistantEntries
      .filter(
        (entry) =>
          entry.category === "Learning space" ||
          selected.some((record) => record.topic.id === entry.id),
      )
      .map((entry) => entry.id);
    const sourceIds = [...new Set(allSources.map((source) => source.id))];
    // Limit generation to the same IDs that the server accepts for this question.
    const format = assistantAnswerSchema.extend({
      suggestions: z
        .array(
          assistantAnswerSchema.shape.suggestions.element.extend({
            id: z.enum(destinations),
          }),
        )
        .max(3),
      sourceIds: sourceIds.length
        ? z.array(z.enum(sourceIds)).max(8)
        : z.array(z.string()).max(0),
    });
    const client = new OpenAI({ apiKey, timeout: 40_000, maxRetries: 0 });
    const response = await client.responses.create(
      {
        model,
        ...(model === "gpt-6.1-terra"
          ? { reasoning: { effort: "low" as const } }
          : {}),
        store: false,
        max_output_tokens: 2500,
        instructions: assistantInstructions(selected),
        input: [...history, { role: "user" as const, content: message }],
        text: {
          format: zodTextFormat(format, "learning_assistant"),
        },
      },
      { signal: request.signal },
    );
    if (response.incomplete_details?.reason === "max_output_tokens")
      return failure(
        "output_limit",
        "The answer reached its length limit. Try asking about one point at a time.",
      );
    if (
      response.incomplete_details?.reason === "content_filter" ||
      response.output?.some(
        (item) =>
          item.type === "message" &&
          item.content.some((part) => part.type === "refusal"),
      )
    )
      return failure(
        "declined",
        "The assistant declined this question. Try asking it another way.",
      );
    if (response.status !== "completed" || !response.output_text)
      return failure(
        "incomplete",
        "OpenAI returned an incomplete answer. Please try again.",
      );
    let output: unknown;
    try {
      output = JSON.parse(response.output_text);
    } catch {
      return failure(
        "invalid_json",
        "The assistant returned an unreadable reply. Please try again.",
      );
    }
    const checked = format.safeParse(output);
    if (!checked.success) {
      const invalidReference = checked.error.issues.some((issue) =>
        ["sourceIds", "suggestions"].includes(String(issue.path[0])),
      );
      return invalidReference
        ? failure(
            "reference",
            "The assistant could not verify a source or suggested page. Try naming a specific topic.",
          )
        : failure(
            "format",
            "The reply did not match the expected format. Please try again.",
          );
    }
    const answer = checked.data;
    if (answer.scope === "collection" && !answer.sourceIds.length)
      return failure(
        "missing_source",
        "The answer lacked supporting sources. Please try a more specific question.",
      );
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
    if (status === 401)
      return failure(
        "authentication",
        "OpenAI could not authenticate the server. Check the production API key.",
        status,
      );
    if (status === 403)
      return failure(
        "access",
        "OpenAI denied access. Check the project and key permissions.",
        status,
      );
    if (status === 404)
      return failure(
        "model",
        "The configured assistant model is unavailable. Check OPENAI_MODEL.",
        status,
      );
    if (status === 400 || status === 422)
      return failure(
        "request",
        "OpenAI rejected the assistant request. Check the model and response settings.",
        status,
      );
    if (status === 429)
      return failure(
        "quota",
        "The assistant reached a usage limit. Check API quota or try again later.",
        status,
      );
    if (error instanceof OpenAI.APIConnectionTimeoutError)
      return failure(
        "timeout",
        "The assistant took too long to reply. Please try again.",
      );
    return failure(
      "upstream",
      "The assistant service is unavailable. Please try again shortly.",
      status,
    );
  }
}
