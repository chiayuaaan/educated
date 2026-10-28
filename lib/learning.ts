import { z } from "zod";
import {
  activityId,
  activityValue,
  getLearningTopic,
  learningRewards,
  learningTopics,
} from "@/content/learning";
export const learningStorageKey = "educated:learning:v1";
const topicIds = new Set(learningTopics.map((t) => t.id));
const activities = new Set(
  learningTopics.flatMap((t) => [
    activityId(t.id, "quiz"),
    activityId(t.id, "cards"),
  ]),
);
const schema = z
  .object({
    version: z.literal(1),
    explored: z.array(z.string().refine((id) => topicIds.has(id))).max(30),
    completions: z
      .array(
        z.object({
          id: z.string().refine((id) => activities.has(id)),
          score: z.number().int().min(0).max(3),
          at: z.number().int().nonnegative(),
        }),
      )
      .max(40),
    purchases: z
      .array(
        z.object({
          id: z
            .string()
            .refine((id) => learningRewards.some((r) => r.id === id)),
          at: z.number().int().nonnegative(),
        }),
      )
      .max(10),
    notes: z.record(
      z.string().refine((id) => topicIds.has(id)),
      z.string().max(1600),
    ),
  })
  .strict();
export type LearningState = z.infer<typeof schema>;
export const emptyLearningState = (): LearningState => ({
  version: 1,
  explored: [],
  completions: [],
  purchases: [],
  notes: {},
});
export function earnedDiamonds(state: LearningState) {
  return state.completions.reduce((sum, c) => sum + activityValue(c.id), 0);
}
export function diamonds(state: LearningState) {
  return (
    earnedDiamonds(state) -
    state.purchases.reduce(
      (sum, p) => sum + (learningRewards.find((r) => r.id === p.id)?.cost ?? 0),
      0,
    )
  );
}
export function rewardUnlocked(state: LearningState, id: string) {
  return state.purchases.some((p) => p.id === id);
}
export function topicAccessible(state: LearningState, id: string) {
  const topic = getLearningTopic(id);
  return !!topic && (!topic.reward || rewardUnlocked(state, topic.reward));
}
export function cleanLearningState(input: unknown): LearningState {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return emptyLearningState();
  const data = parsed.data;
  const completions = Array.from(new Set(data.completions.map((c) => c.id)))
    .map((id) => {
      const rows = data.completions.filter((c) => c.id === id);
      return {
        id,
        score: Math.max(...rows.map((r) => r.score)),
        at: Math.min(...rows.map((r) => r.at)),
      };
    })
    .filter((c) => (c.id.endsWith(":cards") ? c.score === 3 : c.score >= 2))
    .sort((a, b) => a.id.localeCompare(b.id));
  let state: LearningState = {
    version: 1,
    explored: [...new Set(data.explored)].sort(),
    completions,
    purchases: [],
    notes: Object.fromEntries(
      Object.entries(data.notes).sort(([a], [b]) => a.localeCompare(b)),
    ),
  };
  for (const purchase of [...data.purchases].sort(
    (a, b) => a.at - b.at || a.id.localeCompare(b.id),
  )) {
    const reward = learningRewards.find((r) => r.id === purchase.id)!;
    if (!rewardUnlocked(state, purchase.id) && diamonds(state) >= reward.cost)
      state = { ...state, purchases: [...state.purchases, purchase] };
  }
  return state;
}
export function readLearningState(raw: string | null) {
  if (!raw || raw.length > 50_000) return emptyLearningState();
  try {
    return cleanLearningState(JSON.parse(raw));
  } catch {
    return emptyLearningState();
  }
}
export function mergeLearningState(a: LearningState, b: LearningState) {
  return cleanLearningState({
    version: 1,
    explored: [...new Set([...a.explored, ...b.explored])],
    completions: [...a.completions, ...b.completions].slice(-40),
    purchases: [...a.purchases, ...b.purchases].slice(-10),
    notes: { ...a.notes, ...b.notes },
  });
}
export function evaluateQuiz(topicId: string, answers: unknown) {
  const topic = getLearningTopic(topicId);
  const parsed = z
    .array(z.number().int().nonnegative())
    .length(3)
    .safeParse(answers);
  if (
    !topic ||
    !parsed.success ||
    parsed.data.some((a, i) => a >= topic.questions[i].options.length)
  )
    return null;
  const correct = topic.questions.map((q, i) => q.answer === parsed.data[i]);
  const score = correct.filter(Boolean).length;
  return { score, correct, passed: score >= 2 };
}
export function completeLearning(
  state: LearningState,
  topicId: string,
  kind: "quiz" | "cards",
  payload: unknown,
  now = Date.now(),
) {
  const topic = getLearningTopic(topicId);
  if (
    !topic ||
    !state.explored.includes(topicId) ||
    !topicAccessible(state, topicId)
  )
    return { state, earned: 0, ok: false };
  const evaluation = kind === "quiz" ? evaluateQuiz(topicId, payload) : null;
  const validCards =
    kind === "cards" &&
    Array.isArray(payload) &&
    payload.length === topic.cards.length &&
    topic.cards.every((c) => payload.includes(c.id)) &&
    new Set(payload).size === topic.cards.length;
  const score = evaluation?.score ?? (validCards ? 3 : 0);
  if (!(evaluation?.passed || validCards))
    return { state, earned: 0, ok: false };
  const id = activityId(topicId, kind),
    prior = state.completions.find((c) => c.id === id);
  const completion = {
    id,
    score: Math.max(prior?.score ?? 0, score),
    at: prior?.at ?? now,
  };
  return {
    state: {
      ...state,
      completions: [
        ...state.completions.filter((c) => c.id !== id),
        completion,
      ],
    },
    earned: prior ? 0 : activityValue(id),
    ok: true,
  };
}
export function buyLearningReward(
  state: LearningState,
  id: string,
  now = Date.now(),
) {
  const reward = learningRewards.find((r) => r.id === id);
  if (!reward)
    return { state, error: "That discovery is not in the collection." };
  if (rewardUnlocked(state, id))
    return { state, error: "You already own this discovery." };
  if (diamonds(state) < reward.cost)
    return {
      state,
      error: `You need ${reward.cost - diamonds(state)} more diamonds.`,
    };
  return {
    state: { ...state, purchases: [...state.purchases, { id, at: now }] },
    error: "",
  };
}
export function badgeProgress(
  state: LearningState,
  id: string,
): { current: number; total: number } {
  const done = state.completions;
  if (["curie", "blitz", "wave"].includes(id))
    return {
      current: done.filter((c) => c.id.startsWith(`${id}:`)).length,
      total: 2,
    };
  if (id === "first") return { current: Math.min(1, done.length), total: 1 };
  if (id === "perfect")
    return {
      current: Number(
        done.some((c) => c.id.endsWith(":quiz") && c.score === 3),
      ),
      total: 1,
    };
  if (id === "cards")
    return {
      current: Math.min(3, done.filter((c) => c.id.endsWith(":cards")).length),
      total: 3,
    };
  if (id === "explorer")
    return {
      current: done.filter((c) =>
        ["curie", "blitz", "wave"].some((t) => c.id.startsWith(`${t}:`)),
      ).length,
      total: 6,
    };
  return { current: state.purchases.length, total: learningRewards.length };
}
