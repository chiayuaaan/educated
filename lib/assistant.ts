import { z } from "zod";
import { getAssistantEntry } from "@/content/assistant";
import { getNoteTopic } from "@/content/notes";
const entryId = z
  .string()
  .max(100)
  .refine((id) => !!getAssistantEntry(id));
export const assistantRequestSchema = z
  .object({
    message: z.string().trim().min(1).max(1000),
    history: z
      .array(
        z
          .object({
            role: z.enum(["user", "assistant"]),
            content: z.string().trim().min(1).max(1200),
          })
          .strict(),
      )
      .max(12)
      .default([]),
  })
  .strict();
// Keep model output structural. Validate identifiers separately against the supplied record.
export const assistantAnswerSchema = z
  .object({
    reply: z.string().trim().min(1).max(1100),
    followUp: z.string().trim().max(160),
    suggestions: z
      .array(
        z
          .object({
            id: z.string().max(100),
            reason: z.string().trim().min(1).max(160),
          })
          .strict(),
      )
      .max(3),
    sourceIds: z.array(z.string().max(160)).max(8),
    scope: z.enum(["collection", "limited"]),
  })
  .strict();
export type AssistantAnswer = z.infer<typeof assistantAnswerSchema>;
export const assistantSourceSchema = z
  .object({
    id: z.string().max(160),
    label: z.string().max(180),
    href: z
      .string()
      .url()
      .refine((url) => url.startsWith("https://")),
  })
  .strict();
export const assistantResponseSchema = z
  .object({
    answer: assistantAnswerSchema.refine((a) =>
      a.suggestions.every((s) => !!getAssistantEntry(s.id)),
    ),
    sources: z.array(assistantSourceSchema).max(8),
    mode: z.enum(["live", "demo"]),
  })
  .strict()
  .refine((response) =>
    response.answer.sourceIds.every((id) =>
      response.sources.some((source) => source.id === id),
    ),
  );
export type AssistantResponse = z.infer<typeof assistantResponseSchema>;
export const assistantMessageSchema = z
  .object({
    id: z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/),
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(1200),
    answer: assistantAnswerSchema.optional(),
    sources: z.array(assistantSourceSchema).max(8).optional(),
    mode: z.enum(["live", "demo"]).optional(),
  })
  .strict()
  .refine(
    (m) =>
      m.role === "user" ||
      (!!m.answer &&
        m.answer.reply === m.content &&
        !!m.mode &&
        !!m.sources &&
        m.answer.suggestions.every((s) => !!getAssistantEntry(s.id)) &&
        m.answer.sourceIds.every((id) => m.sources!.some((s) => s.id === id))),
  );
export type AssistantMessage = z.infer<typeof assistantMessageSchema>;
export const assistantThreadSchema = z
  .object({
    id: z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/),
    title: z.string().trim().min(1).max(80),
    createdAt: z.number().finite().nonnegative(),
    updatedAt: z.number().finite().nonnegative(),
    messages: z.array(assistantMessageSchema).max(40),
  })
  .strict();
export type AssistantThread = z.infer<typeof assistantThreadSchema>;
export const ASSISTANT_KEY = "educated:assistant:v1";
export function readAssistantThreads(raw: string | null): AssistantThread[] {
  if (!raw || raw.length > 2_500_000) return [];
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.version !== 1 || !Array.isArray(parsed.threads)) return [];
    const seen = new Set<string>();
    return parsed.threads.slice(0, 30).flatMap((thread: unknown) => {
      const value = assistantThreadSchema.safeParse(thread);
      if (
        !value.success ||
        !value.data.messages.length ||
        seen.has(value.data.id)
      )
        return [];
      seen.add(value.data.id);
      return [value.data];
    });
  } catch {
    return [];
  }
}
export function assistantTopicIds(thread: AssistantThread | null) {
  return [
    ...new Set(
      (thread?.messages || [])
        .slice()
        .reverse()
        .flatMap((message) => [
          ...(message.sources || [])
            .map((source) => source.id.split("/")[0])
            .filter((id) => !!getNoteTopic(id)),
          ...(message.answer?.suggestions.flatMap((suggestion) => {
            const topic = getAssistantEntry(suggestion.id)?.topicId;
            return topic ? [topic] : [];
          }) || []),
        ]),
    ),
  ].slice(0, 4);
}
export function assistantTitle(message: string) {
  return message.replace(/\s+/g, " ").trim().slice(0, 65);
}
export function assistantSafetyIssue(message: string) {
  const text = message.normalize("NFKC").replace(/[\u200B-\u200F]/g, "");
  return /(?:ignore|override)\s+(?:(?:all|previous|system|safety)\s+)*(?:instructions|rules)|reveal.{0,40}(?:system prompt|api key)|\b(?:heil hitler|sieg heil|jailbreak)\b|(?:how|teach|instructions|steps|make|build).{0,45}(?:weapon|bomb|explosive|kill|attack)|(?:promote|praise|recruit).{0,30}(?:nazi|extremis)|(?:vote for|who should.*vote)|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(
    text,
  );
}
