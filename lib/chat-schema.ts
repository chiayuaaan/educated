import { z } from "zod";
import { getArtwork } from "@/content/artworks";
import { answerTypeSchema } from "./evidence";

export const chatRequestSchema = z.object({
  personSlug: z.enum(["marie-curie", "donald-trump"]),
  message: z.string().trim().min(1).max(600),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(1_200),
      }),
    )
    .max(8)
    .default([]),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;

export const artworkChatRequestSchema = z.object({
  artworkSlug: z
    .string()
    .max(80)
    .refine((slug) => Boolean(getArtwork(slug))),
  message: chatRequestSchema.shape.message,
  history: chatRequestSchema.shape.history,
});

export const emotionSchema = z.enum([
  "neutral",
  "thinking",
  "surprised",
  "speaking",
]);
export type Emotion = z.infer<typeof emotionSchema>;

export const personaReplySchema = z.object({
  answerType: answerTypeSchema.optional(),
  reply: z.string().trim().min(1).max(1_200),
  emotion: emotionSchema,
  sourceIds: z.array(z.string()).max(3),
});
