import { z } from "zod";
import {
  personalityAxes,
  personalityQuestions,
  personalityProfiles,
  type PersonalityAnswer,
} from "@/content/personality";

export const personalityDraftKey = "educated:personality:draft:v1";
export const personalityResultKey = "educated:personality:result:v1";
const answerSchema = z.union([
  z.literal(-2),
  z.literal(-1),
  z.literal(0),
  z.literal(1),
  z.literal(2),
]);
export const personalityBinsSchema = z.tuple([
  z.number().int().min(0).max(16),
  z.number().int().min(0).max(16),
  z.number().int().min(0).max(16),
  z.number().int().min(0).max(16),
]);
export type PersonalityBins = z.infer<typeof personalityBinsSchema>;
export type PersonalityDraft = {
  version: 1;
  started: boolean;
  step: number;
  answers: (PersonalityAnswer | null)[];
};
const draftSchema = z
  .object({
    version: z.literal(1),
    started: z.boolean(),
    step: z
      .number()
      .int()
      .min(0)
      .max(personalityQuestions.length - 1),
    answers: z
      .array(answerSchema.nullable())
      .length(personalityQuestions.length),
  })
  .strict();
export function emptyPersonalityDraft(): PersonalityDraft {
  return {
    version: 1,
    started: false,
    step: 0,
    answers: Array(personalityQuestions.length).fill(null),
  };
}
export function cleanPersonalityDraft(raw: unknown): PersonalityDraft {
  const parsed = draftSchema.safeParse(raw);
  if (!parsed.success) return emptyPersonalityDraft();
  const missing = parsed.data.answers.findIndex((a) => a === null);
  return {
    ...parsed.data,
    step: missing >= 0 ? Math.min(parsed.data.step, missing) : parsed.data.step,
  };
}
export function scorePersonality(answers: unknown): PersonalityBins | null {
  const valid = z
    .array(answerSchema)
    .length(personalityQuestions.length)
    .safeParse(answers);
  if (!valid.success) return null;
  return personalityAxes.map((axis) =>
    personalityQuestions.reduce(
      (sum, q, i) =>
        sum + (q.axis === axis.id ? valid.data[i] * q.direction : 0),
      8,
    ),
  ) as PersonalityBins;
}
export function personalityBreakdown(bins: PersonalityBins) {
  return personalityAxes.map((axis, i) => {
    const exact = (bins[i] * 100) / 16;
    const leftPercent = Math.round(exact);
    return {
      ...axis,
      exact,
      leftPercent,
      rightPercent: 100 - leftPercent,
      balanced: exact === 50,
      dominantLabel:
        exact === 50 ? "Balanced" : exact > 50 ? axis.left : axis.right,
      insight:
        exact === 50
          ? axis.balancedInsight
          : exact > 50
            ? axis.leftInsight
            : axis.rightInsight,
    };
  });
}
export function personalityMatch(bins: PersonalityBins) {
  const breakdown = personalityBreakdown(bins);
  const ranked = personalityProfiles
    .map((profile) => ({
      profile,
      distance:
        breakdown.reduce(
          (sum, axis) =>
            sum + ((axis.exact - profile.targets[axis.id]) / 100) ** 2,
          0,
        ) / breakdown.length,
    }))
    .sort(
      (a, b) =>
        a.distance - b.distance || a.profile.id.localeCompare(b.profile.id),
    );
  const profile = ranked[0].profile;
  const reasons = [...breakdown]
    .sort(
      (a, b) =>
        Math.abs(a.exact - profile.targets[a.id]) -
        Math.abs(a.exact - 50) * 0.2 -
        (Math.abs(b.exact - profile.targets[b.id]) -
          Math.abs(b.exact - 50) * 0.2),
    )
    .slice(0, 3)
    .map((axis) => ({ axis, connection: profile.connections[axis.id] }));
  return {
    profile,
    breakdown,
    reasons,
    others: ranked.slice(1, 3).map((r) => r.profile),
    balanced: breakdown.every((a) => Math.abs(a.exact - 50) <= 12.5),
    closeCall: ranked[1].distance - ranked[0].distance < 0.005,
  };
}
export function sharedPersonalityResult(params: {
  p?: string | string[];
  v?: string | string[];
}) {
  if (params.p === undefined && params.v === undefined)
    return { status: "none" as const };
  if (
    params.v !== "1" ||
    typeof params.p !== "string" ||
    !/^(?:[0-9]|1[0-6])(?:\.(?:[0-9]|1[0-6])){3}$/.test(params.p)
  )
    return { status: "invalid" as const };
  const parsed = personalityBinsSchema.safeParse(
    params.p.split(".").map(Number),
  );
  return parsed.success
    ? { status: "shared" as const, bins: parsed.data }
    : { status: "invalid" as const };
}
export function personalitySharePath(bins: PersonalityBins) {
  const valid = personalityBinsSchema.parse(bins);
  return `/personality/results?v=1&p=${valid.join(".")}`;
}
