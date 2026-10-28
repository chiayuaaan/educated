// @vitest-environment node
import { describe, it, expect } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  learningTopics,
  learningRewards,
  learningBadges,
} from "@/content/learning";
import {
  badgeProgress,
  buyLearningReward,
  cleanLearningState,
  completeLearning,
  diamonds,
  emptyLearningState,
  evaluateQuiz,
  mergeLearningState,
  rewardUnlocked,
  readLearningState,
  topicAccessible,
  type LearningState,
} from "@/lib/learning";
function starterState() {
  let state: LearningState = {
    ...emptyLearningState(),
    explored: ["curie", "blitz", "wave"],
  };
  for (const topic of learningTopics.slice(0, 3)) {
    state = completeLearning(
      state,
      topic.id,
      "quiz",
      topic.questions.map((q) => q.answer),
      1,
    ).state;
    state = completeLearning(
      state,
      topic.id,
      "cards",
      topic.cards.map((c) => c.id),
      2,
    ).state;
  }
  return state;
}
describe("learning economy", () => {
  it("reads bounded, versioned snapshots and discards malformed or oversized data", () => {
    for (const raw of [null, "{not json}", "x".repeat(50001), '{"version":2}'])
      expect(readLearningState(raw)).toEqual(emptyLearningState());
    const state = starterState();
    expect(readLearningState(JSON.stringify(state)).completions).toHaveLength(
      6,
    );
  });
  it("ships six sourced trails, with valid questions, cards and existing original assets", () => {
    expect(learningTopics).toHaveLength(6);
    for (const t of learningTopics) {
      expect(t.questions).toHaveLength(3);
      expect(t.cards).toHaveLength(3);
      expect(new Set(t.cards.map((c) => c.id)).size).toBe(3);
      for (const q of t.questions) {
        expect(q.options).toHaveLength(3);
        expect(q.options[q.answer]).toBeTruthy();
        expect(q.explanation.length).toBeGreaterThan(40);
      }
      expect(t.source.href).toMatch(/^https:\/\//);
      expect(existsSync(join(process.cwd(), "public", t.image))).toBe(true);
    }
    expect(learningRewards.map((r) => r.kind)).toEqual([
      "People",
      "Events",
      "Artwork",
    ]);
  });
  it("requires exploration and two correct quiz responses, with no negative marking", () => {
    const blank = emptyLearningState(),
      answers = [1, 0, 2];
    expect(completeLearning(blank, "curie", "quiz", answers).ok).toBe(false);
    const state = { ...blank, explored: ["curie"] };
    expect(evaluateQuiz("curie", [1, 0, 0])).toMatchObject({
      score: 2,
      passed: true,
    });
    expect(completeLearning(state, "curie", "quiz", [0, 1, 0]).earned).toBe(0);
    expect(completeLearning(state, "curie", "quiz", answers).earned).toBe(15);
    for (const bad of [[1, 0], [1, 0, 9], ["1", 0, 2], null])
      expect(evaluateQuiz("curie", bad)).toBeNull();
  });
  it("awards only once while allowing a better quiz result on a retry", () => {
    let state = { ...emptyLearningState(), explored: ["curie"] };
    const first = completeLearning(state, "curie", "quiz", [1, 0, 0], 10);
    expect(first.earned).toBe(15);
    const retry = completeLearning(first.state, "curie", "quiz", [1, 0, 2], 20);
    expect(retry.earned).toBe(0);
    expect(retry.state.completions).toEqual([
      { id: "curie:quiz", score: 3, at: 10 },
    ]);
    expect(diamonds(retry.state)).toBe(15);
  });
  it("requires every unique flashcard to be remembered before rewarding", () => {
    const state = { ...emptyLearningState(), explored: ["curie"] };
    expect(
      completeLearning(state, "curie", "cards", [
        "elements",
        "elements",
        "xray",
      ]).ok,
    ).toBe(false);
    expect(
      completeLearning(state, "curie", "cards", ["elements", "method"]).ok,
    ).toBe(false);
    const done = completeLearning(state, "curie", "cards", [
      "xray",
      "elements",
      "method",
    ]);
    expect(done.earned).toBe(10);
    expect(
      completeLearning(done.state, "curie", "cards", [
        "xray",
        "elements",
        "method",
      ]).earned,
    ).toBe(0);
  });
  it("funds all three unlocks from the starter trails without deducting badges", () => {
    let state = starterState();
    expect(diamonds(state)).toBe(75);
    const earned = learningBadges.filter((b) => {
      const p = badgeProgress(state, b.id);
      return p.current >= p.total;
    }).length;
    expect(earned).toBe(7);
    for (const reward of learningRewards) {
      expect(rewardUnlocked(state, reward.id)).toBe(false);
      state = buyLearningReward(state, reward.id, 5).state;
      expect(rewardUnlocked(state, reward.id)).toBe(true);
    }
    expect(diamonds(state)).toBe(0);
    expect(badgeProgress(state, "collector")).toEqual({ current: 3, total: 3 });
    expect(badgeProgress(state, "curie")).toEqual({ current: 2, total: 2 });
    expect(buyLearningReward(state, learningRewards[0].id).error).toContain(
      "already own",
    );
    expect(
      buyLearningReward(emptyLearningState(), learningRewards[0].id).error,
    ).toContain("25 more");
  });
  it("keeps bonus topics inaccessible until their own reward is unlocked", () => {
    const state = starterState();
    expect(topicAccessible(state, "newton")).toBe(false);
    expect(
      completeLearning(
        { ...state, explored: [...state.explored, "newton"] },
        "newton",
        "quiz",
        [1, 0, 2],
      ).ok,
    ).toBe(false);
    const unlocked = buyLearningReward(state, "newton-study").state;
    expect(topicAccessible(unlocked, "newton")).toBe(true);
    expect(topicAccessible(unlocked, "principia")).toBe(false);
    expect(topicAccessible(unlocked, "curie")).toBe(true);
  });
  it("sanitizes damaged storage, duplicates and overdrafts instead of trusting a stored balance", () => {
    expect(cleanLearningState({ version: 2 })).toEqual(emptyLearningState());
    expect(
      cleanLearningState({ ...emptyLearningState(), balance: 999 }),
    ).toEqual(emptyLearningState());
    const state = starterState();
    const clean = cleanLearningState({
      ...state,
      completions: [...state.completions, ...state.completions],
      purchases: [
        { id: "newton-study", at: 1 },
        { id: "newton-study", at: 2 },
        { id: "principia-story", at: 3 },
        { id: "cypresses-painting", at: 4 },
      ],
    });
    expect(clean.completions).toHaveLength(6);
    expect(diamonds(clean)).toBe(0);
    expect(clean.purchases).toHaveLength(3);
    expect(
      cleanLearningState({
        ...emptyLearningState(),
        purchases: [{ id: "newton-study", at: 1 }],
      }).purchases,
    ).toHaveLength(0);
  });
  it("merges tab snapshots idempotently and reconciles conflicting spends without negative balances", () => {
    const seed = completeLearning(
      { ...emptyLearningState(), explored: ["curie"] },
      "curie",
      "quiz",
      [1, 0, 2],
      1,
    ).state;
    const funded = completeLearning(
      seed,
      "curie",
      "cards",
      ["elements", "method", "xray"],
      2,
    ).state;
    const a = buyLearningReward(funded, "newton-study", 3).state,
      b = buyLearningReward(funded, "cypresses-painting", 4).state;
    const merged = mergeLearningState(a, b);
    expect(merged.purchases).toEqual([{ id: "newton-study", at: 3 }]);
    expect(diamonds(merged)).toBe(0);
    expect(mergeLearningState(merged, merged)).toEqual(merged);
  });
});
