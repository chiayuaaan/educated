import { describe, expect, it } from "vitest";
import { normalizeAnswerType } from "@/lib/evidence";
import { learningPaths } from "@/content/learning-paths";
import { learningTopics } from "@/content/learning";
import {
  emptyPractice,
  makeMistakeDeck,
  makeNotesReview,
  makePersonalNoteReview,
  pathDone,
  readPractice,
} from "@/lib/practice";
import { emptyLearningState } from "@/lib/learning";
import { compareDiscussion } from "@/lib/discussion-comparison";
import { preparedDiscussionReply } from "@/lib/discussion";
import type { NoteDeck } from "@/lib/notes";

describe("honest evidence labels", () => {
  it("does not turn a source ID into an independent confidence verdict", () => {
    expect(normalizeAnswerType(undefined, ["record"])).toBeUndefined();
    expect(normalizeAnswerType("95% confident", ["record"])).toBeUndefined();
    expect(normalizeAnswerType("documented", [])).toBe("limited");
    expect(normalizeAnswerType("interpretation", [])).toBe("interpretation");
    expect(normalizeAnswerType("documented", ["record"])).toBe("documented");
  });
});
describe("learning paths and revision", () => {
  it("has reachable existing content and a valid quiz in every path", () => {
    for (const p of learningPaths) {
      expect(new Set(p.steps.map((s) => s.id)).size).toBe(p.steps.length);
      expect(p.steps.reduce((n, s) => n + s.minutes, 0)).toBeLessThanOrEqual(
        15,
      );
      for (const step of p.steps) {
        expect(step.href).toMatch(/^\/(?!\/)/);
        if (step.quiz)
          expect(learningTopics.some((t) => t.id === step.quiz)).toBe(true);
      }
    }
  });
  it("restores valid progress without accepting invented paths or forged quiz completion", () => {
    const practice = readPractice(
      JSON.stringify({
        version: 1,
        paths: {
          "follow-the-evidence": {
            launched: ["setting", "check"],
            done: ["setting", "check", "unknown"],
          },
          invented: { launched: ["hi"], done: ["hi"] },
        },
        decks: [],
      }),
    );
    expect(Object.keys(practice.paths)).toEqual(["follow-the-evidence"]);
    expect(
      pathDone("follow-the-evidence", practice, emptyLearningState()),
    ).toEqual(["setting"]);
    const learning = emptyLearningState();
    learning.completions = [{ id: "curie:quiz", score: 2, at: 1 }];
    expect(pathDone("follow-the-evidence", practice, learning)).toEqual([
      "setting",
      "check",
    ]);
    expect(readPractice("broken")).toEqual(emptyPractice());
  });
  it("makes source-linked cards only for answers actually missed", () => {
    const t = learningTopics[0],
      answers = t.questions.map((q) => q.answer);
    expect(makeMistakeDeck(t.id, answers)).toBeNull();
    answers[0] = (answers[0] + 1) % t.questions[0].options.length;
    const d = makeMistakeDeck(t.id, answers)!;
    expect(d.cards).toHaveLength(1);
    expect(d.cards[0].front).toBe(t.questions[0].prompt);
    expect(d.cards[0].back).toContain(t.questions[0].explanation);
    expect(d.cards[0].sources).toEqual([t.source]);
    expect(makeMistakeDeck(t.id, [999, 0, 0])).toBeNull();
  });
  it("uses only selected note blocks and preserves their source links", () => {
    const deck = {
      id: "test",
      title: "My notes",
      slides: [
        {
          title: "One",
          blocks: [{ label: "Method", text: "Repeated measurement." }],
          sourceIds: ["a"],
        },
        {
          title: "Two",
          blocks: [{ label: "Another", text: "Do not include me." }],
          sourceIds: ["b"],
        },
      ],
      sources: [
        { id: "a", label: "Record A", href: "https://example.org/a" },
        { id: "b", label: "Record B", href: "https://example.org/b" },
      ],
    } as NoteDeck;
    expect(makeNotesReview(deck, [])).toBeNull();
    const review = makeNotesReview(deck, [0])!;
    expect(review.cards).toHaveLength(1);
    expect(review.cards[0].back).toBe("Repeated measurement.");
    expect(review.cards[0].sources).toEqual([
      { label: "Record A", href: "https://example.org/a" },
    ]);
    const stored = readPractice(
      JSON.stringify({ ...emptyPractice(), decks: [review] }),
    );
    expect(stored.decks).toHaveLength(1);
    expect(
      readPractice(
        JSON.stringify({
          ...emptyPractice(),
          decks: [
            {
              ...review,
              cards: [
                {
                  ...review.cards[0],
                  sources: [{ label: "bad", href: "javascript:alert(1)" }],
                },
              ],
            },
          ],
        }),
      ).decks,
    ).toHaveLength(0);
  });
  it("keeps personal notes clearly separate from prepared quiz answers", () => {
    const d = makePersonalNoteReview("curie", "My own reflection.")!;
    expect(d.origin).toBe("personal-note");
    expect(d.cards[0].back).toBe("My own reflection.");
    expect(makePersonalNoteReview("unknown", "Note")).toBeNull();
  });
});
describe("transcript-grounded discussion comparison", () => {
  it("quotes actual contributions and never assumes shared language means agreement", () => {
    const result = compareDiscussion(
      ["marie-curie", "albert-einstein"],
      [
        { speaker: "marie-curie", content: "Careful observation matters." },
        {
          speaker: "albert-einstein",
          content: "Observation can reveal an assumption.",
        },
      ],
    );
    expect(result.sharedFocus).toContain("Observation");
    expect(result.alignment).toEqual([]);
    expect(result.differences).toEqual([]);
    expect(result.voices[1].excerpt).toBe(
      "Observation can reveal an assumption.",
    );
  });
  it("does not classify disagreement as agreement or invent absent participants", () => {
    const result = compareDiscussion(
      ["marie-curie", "albert-einstein"],
      [
        {
          speaker: "marie-curie",
          content: "I do not agree with that assumption.",
        },
      ],
    );
    expect(result.voices).toHaveLength(1);
    expect(result.alignment).toEqual([]);
    expect(result.differences).toHaveLength(1);
  });
  it("prepared turns refer to an actual previous contribution", () => {
    const reply = preparedDiscussionReply("marie-curie", "ideas", [
      {
        speaker: "albert-einstein",
        content: "Notice an assumption before accepting it.",
      },
    ]);
    expect(reply.reply).toContain("Albert");
    expect(reply.reply).toContain("Notice an assumption before accepting it.");
    const comparison = compareDiscussion(
      ["marie-curie", "albert-einstein"],
      [
        {
          speaker: "albert-einstein",
          content: "Notice an assumption before accepting it.",
        },
        { speaker: "marie-curie", content: reply.reply },
      ],
    );
    expect(comparison.differences).toHaveLength(1);
  });
});
