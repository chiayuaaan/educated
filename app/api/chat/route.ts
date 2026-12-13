import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import {
  artworkChatRequestSchema,
  chatRequestSchema,
  personaReplySchema,
} from "@/lib/chat-schema";
import { getDemoReply, getPersona } from "@/lib/personas";
import { getArtworkDemoReply, getArtworkGuide } from "@/lib/artwork-guide";
import { evidenceInstructions, normalizeAnswerType } from "@/lib/evidence";

export const runtime = "nodejs";

const attempts = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 12;
const MAX_BODY_BYTES = 16_000;
const json = (body: unknown, status = 200) =>
  NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });

function rateLimited(key: string) {
  const now = Date.now();
  for (const [id, entry] of attempts)
    if (entry.resetAt <= now) attempts.delete(id);
  const current = attempts.get(key);
  if (!current || current.resetAt < now) {
    if (attempts.size >= 5_000) return true;
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  current.count += 1;
  return current.count > MAX_REQUESTS;
}

export async function GET() {
  return json({ mode: process.env.OPENAI_API_KEY?.trim() ? "live" : "demo" });
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin)
    return json({ error: "Please send your question from this website." }, 403);
  if (Number(request.headers.get("content-length") || 0) > MAX_BODY_BYTES)
    return json({ error: "Please send a shorter question." }, 413);
  const clientKey =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (rateLimited(clientKey)) {
    return json(
      { error: "Please pause for a minute before asking another question." },
      429,
    );
  }

  let body: unknown;
  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES)
      return json({ error: "Please send a shorter question." }, 413);
    body = JSON.parse(raw);
  } catch {
    return json({ error: "The request must contain valid JSON." }, 400);
  }

  const parsed = chatRequestSchema.safeParse(body);
  const artParsed = artworkChatRequestSchema.safeParse(body);
  const hasBothTargets =
    typeof body === "object" &&
    body !== null &&
    "personSlug" in body &&
    "artworkSlug" in body;
  if ((!parsed.success && !artParsed.success) || hasBothTargets) {
    return json({ error: "Please send a shorter, valid question." }, 400);
  }

  const data = artParsed.success
    ? artParsed.data
    : parsed.success
      ? parsed.data
      : null;
  if (!data) return json({ error: "Choose an artwork or a person." }, 400);
  const { message, history } = data;
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey)
    return json({
      ...("artworkSlug" in data
        ? getArtworkDemoReply(data.artworkSlug, message)
        : getDemoReply(data.personSlug, message)),
      mode: "demo",
    });

  const persona =
    "artworkSlug" in data
      ? getArtworkGuide(data.artworkSlug)
      : getPersona(data.personSlug);
  const model = process.env.OPENAI_MODEL?.trim() || "gpt-5.4-mini";
  // Only log fixed categories and numeric statuses. SDK messages may contain private data.
  function failure(reason: string, error: string, status?: number) {
    console.warn("Conversation failed", { reason, status });
    return json({ error }, 502);
  }
  try {
    const client = new OpenAI({ apiKey, timeout: 40_000, maxRetries: 0 });
    const response = await client.responses.create(
      {
        model,
        instructions: `${persona.instructions}\n${evidenceInstructions}`,
        input: [...history, { role: "user" as const, content: message }],
        store: false,
        max_output_tokens: 3_000,
        text: {
          format: {
            type: "json_schema",
            name: "persona_reply",
            strict: true,
            schema: {
              type: "object",
              properties: {
                answerType: {
                  type: "string",
                  enum: [
                    "documented",
                    "interpretation",
                    "limited",
                    "conversation",
                  ],
                },
                reply: { type: "string" },
                emotion: {
                  type: "string",
                  enum: ["neutral", "thinking", "surprised", "speaking"],
                },
                sourceIds: {
                  type: "array",
                  items: {
                    type: "string",
                    enum: persona.sources.map((source) => source.id),
                  },
                },
              },
              required: ["reply", "emotion", "sourceIds", "answerType"],
              additionalProperties: false,
            },
          },
        },
      },
      { signal: request.signal },
    );
    if (response.incomplete_details?.reason === "max_output_tokens")
      return failure(
        "output_limit",
        "The reply reached its length limit. Try asking about one point at a time.",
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
        "The model declined this question. Try asking it another way.",
      );
    if (response.status !== "completed" || !response.output_text)
      return failure(
        "incomplete",
        "OpenAI returned no complete answer. Please try again.",
      );
    let output: unknown;
    try {
      output = JSON.parse(response.output_text);
    } catch {
      return failure(
        "invalid_json",
        "The reply was unreadable. Please try again.",
      );
    }
    const checked = personaReplySchema.safeParse(output);
    if (!checked.success)
      return failure(
        "invalid_format",
        "The reply did not match the expected format. Please try again.",
      );
    const result = checked.data;
    const allowedIds = new Set(persona.sources.map((source) => source.id));
    const sourceIds = result.sourceIds.filter((id) => allowedIds.has(id));
    return json({
      ...result,
      ...(result.answerType
        ? { answerType: normalizeAnswerType(result.answerType, sourceIds) }
        : {}),
      sourceIds,
      mode: "live",
    });
  } catch (error) {
    // Do not log credentials, message text, prompts or SDK error objects.
    const status = error instanceof OpenAI.APIError ? error.status : undefined;
    if (status === 401)
      return failure(
        "authentication",
        "OpenAI could not authenticate the server. Check OPENAI_API_KEY in the active environment.",
        status,
      );
    if (status === 403)
      return failure(
        "access",
        "OpenAI denied access. Check project and API key permissions.",
        status,
      );
    if (status === 400 || status === 422)
      return failure(
        "request_rejected",
        "OpenAI rejected the request. Check the model and response settings.",
        status,
      );
    if (status === 429)
      return json(
        {
          error:
            "OpenAI is rate limited or the API project has no available quota. Check billing and limits, then try again.",
        },
        503,
      );
    if (status === 404)
      return failure(
        "model_unavailable",
        "The configured OpenAI model is unavailable. Check OPENAI_MODEL in the active environment.",
        status,
      );
    if (error instanceof OpenAI.APIConnectionTimeoutError)
      return failure(
        "timeout",
        "OpenAI took too long to reply. Please try again.",
      );
    return failure(
      "upstream",
      "The conversation service is unavailable. Please try again shortly.",
      status,
    );
  }
}
