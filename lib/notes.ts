import { z } from "zod";
import { getNoteTopic } from "@/content/notes";

const topicId = z
  .string()
  .max(100)
  .refine((id) => !!getNoteTopic(id));
export const noteMessageSchema = z
  .object({
    role: z.enum(["user", "assistant"]),
    speaker: z.string().trim().min(1).max(60),
    content: z.string().trim().min(1).max(1200),
  })
  .strict();
export type NoteMessage = z.infer<typeof noteMessageSchema>;
export const noteThreadSchema = z
  .object({
    id: z.string().regex(/^[a-zA-Z0-9:_-]{1,120}$/),
    title: z.string().trim().min(1).max(100),
    category: z.enum([
      "People",
      "Artwork",
      "Events",
      "Discussion",
      "Assistant",
    ]),
    topicIds: z.array(topicId).min(1).max(4),
    messages: z.array(noteMessageSchema).max(40),
    updatedAt: z.number().finite().nonnegative(),
  })
  .strict();
export type NoteThread = z.infer<typeof noteThreadSchema>;
export const notesRequestSchema = z
  .object({
    topicIds: z
      .array(topicId)
      .min(1)
      .max(4)
      .refine((ids) => new Set(ids).size === ids.length),
    conversations: z
      .array(
        z
          .object({
            title: z.string().trim().min(1).max(100),
            topicIds: z.array(topicId).min(1).max(4),
            messages: z.array(noteMessageSchema).min(1).max(40),
          })
          .strict(),
      )
      .max(3),
    focus: z.string().trim().max(600),
    format: z.enum(["slides", "revision"]),
  })
  .strict()
  .refine(
    (request) =>
      request.conversations.every((thread) =>
        thread.topicIds.every((id) => request.topicIds.includes(id)),
      ),
    "Conversation topics must be selected",
  );
export type NotesRequest = z.infer<typeof notesRequestSchema>;

export const noteSlideSchema = z
  .object({
    layout: z.enum(["ideas", "connections", "recall", "conversation"]),
    title: z.string().trim().min(1).max(85),
    blocks: z
      .array(
        z
          .object({
            label: z.string().trim().min(1).max(75),
            text: z.string().trim().min(1).max(380),
          })
          .strict(),
      )
      .min(1)
      .max(3),
    sourceIds: z.array(z.string().max(160)).min(1).max(12),
  })
  .strict();
export const noteContentSchema = z
  .object({
    title: z.string().trim().min(1).max(100),
    subtitle: z.string().trim().min(1).max(180),
    slides: z.array(noteSlideSchema).min(3).max(6),
  })
  .strict();
export type NoteContent = z.infer<typeof noteContentSchema>;
export type NoteSlide = z.infer<typeof noteSlideSchema>;
export const noteSourceSchema = z
  .object({
    id: z.string().max(160),
    label: z.string().max(180),
    href: z
      .string()
      .url()
      .refine((url) => url.startsWith("https://")),
  })
  .strict();
export const noteDeckSchema = noteContentSchema
  .extend({
    id: z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/),
    topicIds: z.array(topicId).min(1).max(4),
    sources: z.array(noteSourceSchema).min(1).max(20),
    mode: z.enum(["demo", "live"]),
    format: z.enum(["slides", "revision"]),
    focus: z.string().max(600),
    conversationTitles: z.array(z.string().max(100)).max(3),
    createdAt: z.number().finite().nonnegative(),
    edited: z.boolean(),
  })
  .strict()
  .refine((deck) =>
    deck.slides.every((slide) =>
      slide.sourceIds.every((id) =>
        deck.sources.some((source) => source.id === id),
      ),
    ),
  );
export type NoteDeck = z.infer<typeof noteDeckSchema>;

export const NOTES_KEY = "educated:notes-studio:v1";
export type NotesLibrary = {
  version: 1;
  remember: boolean;
  threads: NoteThread[];
  decks: NoteDeck[];
};
export const emptyNotesLibrary = (): NotesLibrary => ({
  version: 1,
  remember: true,
  threads: [],
  decks: [],
});
export function readNotesLibrary(raw: string | null): NotesLibrary {
  if (!raw || raw.length > 3_000_000) return emptyNotesLibrary();
  try {
    const value = JSON.parse(raw);
    if (!value || value.version !== 1) return emptyNotesLibrary();
    const valid = <T>(
      items: unknown,
      schema: z.ZodType<T>,
      max: number,
    ): T[] =>
      Array.isArray(items)
        ? items.slice(0, max).flatMap((item) => {
            const parsed = schema.safeParse(item);
            return parsed.success ? [parsed.data] : [];
          })
        : [];
    return {
      version: 1,
      remember: value.remember !== false,
      threads: valid(value.threads, noteThreadSchema, 30),
      decks: valid(value.decks, noteDeckSchema, 20),
    };
  } catch {
    return emptyNotesLibrary();
  }
}

export function notesLink(threadId: string) {
  return `/field-notes?thread=${encodeURIComponent(threadId)}`;
}
