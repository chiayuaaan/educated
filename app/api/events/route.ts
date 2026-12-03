import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { evidenceInstructions, normalizeAnswerType } from "@/lib/evidence";
import { getHistoryEvent } from "@/content/events";
import {
  eventDemoReply,
  eventInstructions,
  eventReplySchema,
  eventRequestSchema,
  eventSafetyIssue,
  eventSafetyMessage,
} from "@/lib/event-learning";
export const runtime = "nodejs";
export const maxDuration = 120;
const attempts = new Map<string, { count: number; until: number }>();
const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
export async function GET() {
  return json({ mode: process.env.OPENAI_API_KEY?.trim() ? "live" : "demo" });
}
export async function POST(request: NextRequest) {
  if (
    request.headers.get("origin") &&
    request.headers.get("origin") !== request.nextUrl.origin
  )
    return json({ error: "Please ask from this website." }, 403);
  const now = Date.now();
  for (const [key, value] of attempts)
    if (value.until <= now) attempts.delete(key);
  const key =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const bucket = attempts.get(key) || { count: 0, until: now + 60000 };
  if (attempts.size >= 5000 && !attempts.has(key))
    return json({ error: "Please try again shortly." }, 429);
  attempts.set(key, bucket);
  if (++bucket.count > 12)
    return json(
      { error: "Let’s pause for a minute before the next question." },
      429,
    );
  let body: unknown;
  try {
    const reader = request.body?.getReader();
    if (!reader) return json({ error: "Please send a question." }, 400);
    let bytes = 0,
      raw = "";
    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 16000) {
        await reader.cancel();
        return json({ error: "Please send a shorter question." }, 413);
      }
      raw += decoder.decode(value, { stream: true });
    }
    body = JSON.parse(raw + decoder.decode());
  } catch {
    return json({ error: "Please send a valid question." }, 400);
  }
  const parsed = eventRequestSchema.safeParse(body);
  if (!parsed.success)
    return json(
      { error: "Choose a valid event, guide and short question." },
      400,
    );
  const data = parsed.data,
    event = getHistoryEvent(data.eventSlug)!;
  const userText = [
    data.message,
    ...data.history.map((line) => line.content),
  ].join("\n");
  if (eventSafetyIssue(userText))
    return json({ error: eventSafetyMessage, blocked: true }, 422);
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return json(eventDemoReply(event, data.message, data.clueId));
  try {
    const client = new OpenAI({ apiKey, timeout: 35000, maxRetries: 0 });
    const check = await client.moderations.create(
      { model: "omni-moderation-latest", input: userText },
      { signal: request.signal },
    );
    if (!check.results.length) throw Error("No check");
    if (check.results.some((result) => result.flagged))
      return json({ error: eventSafetyMessage, blocked: true }, 422);
    const response = await client.responses.create(
      {
        model: process.env.OPENAI_MODEL || "gpt-5-mini",
        store: false,
        max_output_tokens: 1800,
        instructions: `${eventInstructions(event)}\n${evidenceInstructions}`,
        input: [
          {
            role: "user",
            content: JSON.stringify({
              question: data.message,
              inspectedClue: data.clueId ?? null,
              recentConversation: data.history,
            }),
          },
        ],
        text: {
          format: {
            type: "json_schema",
            name: "event_guide_reply",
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
                  enum: ["neutral", "thinking", "speaking", "surprised"],
                },
                sourceIds: {
                  type: "array",
                  items: {
                    type: "string",
                    enum: event.sources.map((s) => s.id),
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
    if (response.status !== "completed" || !response.output_text)
      throw Error("Incomplete answer");
    const reply = eventReplySchema.parse(JSON.parse(response.output_text));
    if (eventSafetyIssue(reply.reply))
      return json({ error: eventSafetyMessage, blocked: true }, 422);
    const output = await client.moderations.create(
      { model: "omni-moderation-latest", input: reply.reply },
      { signal: request.signal },
    );
    if (!output.results.length) throw Error("No output check");
    if (output.results.some((result) => result.flagged))
      return json({ error: eventSafetyMessage, blocked: true }, 422);
    return json({
      ...reply,
      ...(reply.answerType
        ? {
            answerType: normalizeAnswerType(
              reply.answerType,
              reply.sourceIds.filter((id) =>
                event.sources.some((s) => s.id === id),
              ),
            ),
          }
        : {}),
      sourceIds: reply.sourceIds.filter((id) =>
        event.sources.some((s) => s.id === id),
      ),
      mode: "live",
    });
  } catch {
    return json(
      {
        error:
          "The guide or safety check couldn’t finish. Your question is still here; please try again.",
      },
      503,
    );
  }
}
