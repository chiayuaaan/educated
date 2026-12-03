import { z } from "zod";
export const answerTypeSchema = z.enum([
  "documented",
  "interpretation",
  "limited",
  "conversation",
]);
export type AnswerType = z.infer<typeof answerTypeSchema>;
export const evidenceInstructions = `Classify answerType as documented only for claims directly supported by the supplied record; interpretation for a possible reading or reconstructed perspective (also for mixed fact and interpretation); limited when the records do not establish the answer; conversation for greetings without factual claims. A source ID is not itself proof that a claim is supported. Do not invent confidence percentages. Return answerType in the JSON.`;
export function normalizeAnswerType(
  value: unknown,
  ids: string[],
): AnswerType | undefined {
  const parsed = answerTypeSchema.safeParse(value);
  if (!parsed.success) return undefined;
  return parsed.data === "documented" && !ids.length ? "limited" : parsed.data;
}
