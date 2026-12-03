import { z } from "zod";
import { getLearningPath } from "@/content/learning-paths";
import { getLearningTopic } from "@/content/learning";
import type { NoteDeck } from "./notes";
import type { LearningState } from "./learning";

const safeHref = z
  .string()
  .max(1000)
  .refine((v) => v.startsWith("https://") || /^\/(?!\/)/.test(v));
const source = z.object({ label: z.string().max(180), href: safeHref });
export const reviewDeckSchema = z
  .object({
    id: z.string().regex(/^[a-zA-Z0-9:_-]{1,120}$/),
    title: z.string().min(1).max(150),
    origin: z.enum(["quiz", "notes", "personal-note"]),
    createdAt: z.number().finite().nonnegative(),
    cards: z
      .array(
        z.object({
          id: z.string().max(150),
          front: z.string().min(1).max(300),
          back: z.string().min(1).max(2000),
          sources: z.array(source).max(20),
        }),
      )
      .min(1)
      .max(30),
    remembered: z.array(z.string().max(150)).max(30),
  })
  .strict();
export type ReviewDeck = z.infer<typeof reviewDeckSchema>;
export type PracticeState = {
  version: 1;
  paths: Record<string, { launched: string[]; done: string[] }>;
  decks: ReviewDeck[];
};
export const PRACTICE_KEY = "educated:learning-paths-and-review:v1";
export const emptyPractice = (): PracticeState => ({
  version: 1,
  paths: {},
  decks: [],
});
export function readPractice(raw: string | null): PracticeState {
  const result = emptyPractice();
  if (!raw || raw.length > 2_000_000) return result;
  try {
    const data = JSON.parse(raw);
    if (data?.version !== 1) return result;
    for (const [id, value] of Object.entries(data.paths ?? {}).slice(0, 20)) {
      const path = getLearningPath(id);
      if (!path || !value || typeof value !== "object") continue;
      const p = value as { launched?: unknown; done?: unknown };
      const valid = (v: unknown) =>
        Array.isArray(v)
          ? [
              ...new Set(
                v.filter(
                  (s): s is string =>
                    typeof s === "string" &&
                    path.steps.some((step) => step.id === s),
                ),
              ),
            ].slice(0, 20)
          : [];
      const launched = valid(p.launched);
      result.paths[id] = {
        launched,
        done: valid(p.done).filter((s) => launched.includes(s)),
      };
    }
    if (Array.isArray(data.decks))
      result.decks = data.decks
        .slice(0, 30)
        .flatMap((d: unknown) => {
          const parsed = reviewDeckSchema.safeParse(d);
          return parsed.success
            ? [
                {
                  ...parsed.data,
                  remembered: parsed.data.remembered.filter((id) =>
                    parsed.data.cards.some((c) => c.id === id),
                  ),
                },
              ]
            : [];
        })
        .filter(
          (d: ReviewDeck, i: number, all: ReviewDeck[]) =>
            all.findIndex((item) => item.id === d.id) === i,
        );
  } catch {
    /* A damaged local record should not block learning. */
  }
  return result;
}
export function pathDone(
  pathId: string,
  practice: PracticeState,
  learning: LearningState,
) {
  const path = getLearningPath(pathId);
  if (!path) return [];
  return path.steps
    .filter((s) =>
      s.quiz
        ? learning.completions.some(
            (c) => c.id === `${s.quiz}:quiz` && c.score >= 2,
          )
        : practice.paths[pathId]?.done.includes(s.id),
    )
    .map((s) => s.id);
}
export function makeMistakeDeck(
  topicId: string,
  answers: number[],
): ReviewDeck | null {
  const topic = getLearningTopic(topicId);
  if (
    !topic ||
    answers.length !== topic.questions.length ||
    answers.some(
      (v, i) => !Number.isInteger(v) || !topic.questions[i].options[v],
    )
  )
    return null;
  const cards = topic.questions.flatMap((q, i) =>
    answers[i] === q.answer
      ? []
      : [
          {
            id: `${topic.id}:q${i}`,
            front: q.prompt,
            back: `${q.options[q.answer]}. ${q.explanation}`,
            sources: [topic.source],
          },
        ],
  );
  return cards.length
    ? {
        id: `quiz-${topic.id}`,
        title: `${topic.title}: another look`,
        origin: "quiz",
        createdAt: Date.now(),
        cards,
        remembered: [],
      }
    : null;
}
export function makeNotesReview(
  deck: NoteDeck,
  selected: number[],
): ReviewDeck | null {
  const cards = deck.slides.flatMap((slide, i) =>
    selected.includes(i)
      ? slide.blocks.map((b, j) => ({
          id: `${deck.id}:${i}:${j}`,
          front: `What do your notes say about ${b.label}?`.slice(0, 300),
          back: b.text,
          sources: deck.sources
            .filter((s) => slide.sourceIds.includes(s.id))
            .map(({ label, href }) => ({ label, href })),
        }))
      : [],
  );
  const candidate = reviewDeckSchema.safeParse({
    id: `notes-${deck.id}`.slice(0, 120),
    title: deck.title.slice(0, 150),
    origin: "notes",
    createdAt: Date.now(),
    cards,
    remembered: [],
  });
  return candidate.success ? candidate.data : null;
}
export function makePersonalNoteReview(
  topicId: string,
  text: string,
): ReviewDeck | null {
  const topic = getLearningTopic(topicId);
  if (!topic || !text.trim() || text.length > 1600) return null;
  return {
    id: `note-${topic.id}`,
    title: `My note: ${topic.title}`,
    origin: "personal-note",
    createdAt: Date.now(),
    cards: [
      {
        id: `note-${topic.id}`,
        front: `What did I want to remember about ${topic.title}?`,
        back: text.trim(),
        sources: [topic.source],
      },
    ],
    remembered: [],
  };
}
