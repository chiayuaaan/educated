import { z } from "zod";
import { learningTopics, rewardForHref } from "@/content/learning";
import { rewardUnlocked, type LearningState } from "./learning";
import {
  getRecommendationEntry,
  learningRecommendationIds,
  recommendationCategories,
  recommendationEntries,
  recommendationInterests,
  type InterestId,
  type RecommendationCategory,
  type RecommendationEntry,
} from "@/content/recommendations";

export const RECOMMENDATIONS_KEY = "educated:recommendations:v1";
const entryId = z.string().refine((id) => !!getRecommendationEntry(id));
const timestamp = z.number().int().min(0).max(8_640_000_000_000_000);
const activityIds = new Set(
  learningTopics.flatMap((t) => [`${t.id}:quiz`, `${t.id}:cards`]),
);
const profileSchema = z
  .object({
    version: z.literal(1),
    interests: z.array(z.enum(recommendationInterests.map((i) => i.id))).max(6),
    tracking: z.boolean(),
    baselineImported: z.boolean(),
    resetAt: timestamp,
    visits: z
      .array(
        z
          .object({
            id: entryId,
            at: timestamp,
            count: z.number().int().min(1).max(10),
          })
          .strict(),
      )
      .max(80),
    activities: z
      .array(
        z
          .object({
            id: z.string().refine((id) => activityIds.has(id)),
            at: timestamp,
          })
          .strict(),
      )
      .max(40),
    saved: z.array(entryId).max(80),
    dismissed: z.array(entryId).max(80),
  })
  .strict();
export type RecommendationProfile = z.infer<typeof profileSchema>;
export const emptyRecommendationProfile = (): RecommendationProfile => ({
  version: 1,
  interests: [],
  tracking: true,
  visits: [],
  activities: [],
  saved: [],
  dismissed: [],
  baselineImported: false,
  resetAt: 0,
});
export function readRecommendationProfile(
  raw: string | null,
): RecommendationProfile {
  if (!raw || raw.length > 60_000) return emptyRecommendationProfile();
  try {
    const parsed = profileSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return emptyRecommendationProfile();
    const p = parsed.data;
    return {
      ...p,
      interests: [...new Set(p.interests)],
      saved: [...new Set(p.saved)],
      dismissed: [...new Set(p.dismissed)],
      visits: p.visits.filter(
        (v, i, all) => all.findIndex((a) => a.id === v.id) === i,
      ),
      activities: p.activities.filter(
        (v, i, all) => all.findIndex((a) => a.id === v.id) === i,
      ),
    };
  } catch {
    return emptyRecommendationProfile();
  }
}
export function recordRecommendationVisit(
  p: RecommendationProfile,
  id: string,
  now = Date.now(),
) {
  if (!p.tracking || !getRecommendationEntry(id)) return p;
  const previous = p.visits.find((v) => v.id === id);
  // Reloads and Strict Mode do not count as multiple discoveries.
  if (previous && now - previous.at < 30 * 60_000) return p;
  return {
    ...p,
    visits: [
      ...p.visits.filter((v) => v.id !== id),
      { id, at: now, count: Math.min(10, (previous?.count ?? 0) + 1) },
    ].slice(-80),
  };
}
export function importLearningSignals(
  p: RecommendationProfile,
  learning: LearningState,
): RecommendationProfile {
  if (!p.tracking) return p;
  const visits = [...p.visits];
  if (!p.baselineImported) {
    for (const id of learning.explored) {
      const mapped = learningRecommendationIds[id];
      if (mapped && !visits.some((v) => v.id === mapped))
        visits.push({ id: mapped, at: 0, count: 1 });
    }
  }
  const activities = [...p.activities];
  for (const c of learning.completions) {
    if (c.at > p.resetAt && !activities.some((a) => a.id === c.id))
      activities.push({ id: c.id, at: c.at });
  }
  if (
    p.baselineImported &&
    visits.length === p.visits.length &&
    activities.length === p.activities.length
  )
    return p;
  return {
    ...p,
    baselineImported: true,
    visits: visits.slice(-80),
    activities: activities.slice(-40),
  };
}
export type RecommendedDiscovery = {
  entry: RecommendationEntry;
  reason: string;
  score: number;
  href: string;
  locked: boolean;
};
function related(a: RecommendationEntry, b: RecommendationEntry) {
  return a.related.includes(b.id) || b.related.includes(a.id);
}
export function recommendationDestination(
  entry: RecommendationEntry,
  learning: LearningState,
) {
  const reward = rewardForHref(entry.href);
  const locked = !!reward && !rewardUnlocked(learning, reward.id);
  return {
    href: locked ? `/collection?focus=${reward!.id}` : entry.href,
    locked,
  };
}
export function recommendDiscoveries(
  p: RecommendationProfile,
  learning: LearningState,
  options: { category?: RecommendationCategory; now?: number } = {},
): RecommendedDiscovery[] {
  const now = options.now ?? Date.now();
  const recent = [...p.visits].sort((a, b) => b.at - a.at).slice(0, 12);
  const candidates = recommendationEntries.filter(
    (e) =>
      !p.dismissed.includes(e.id) &&
      (!options.category || e.category === options.category),
  );
  const ranked = candidates
    .map((entry, index) => {
      let score = 10 - index / 100,
        reason = "A starting point from the Educated? collection",
        best = 0;
      const interest = p.interests.find((i) => entry.interests.includes(i));
      if (interest) {
        score +=
          22 +
          p.interests.filter((i) => entry.interests.includes(i)).length * 2;
        reason = `Matches your interest in ${recommendationInterests.find((i) => i.id === interest)!.label.toLowerCase()}`;
        best = 22;
      }
      for (const visit of recent) {
        const from = getRecommendationEntry(visit.id)!;
        if (from.id === entry.id) continue;
        const overlap = entry.interests.filter((i) =>
          from.interests.includes(i),
        ).length;
        const relevance = related(from, entry)
          ? 32
          : overlap
            ? 10 + overlap * 2
            : 0;
        const age = visit.at ? Math.max(0, now - visit.at) / 86_400_000 : 30;
        const weight = relevance / (1 + age / 30);
        score += weight * (1 + Math.min(visit.count - 1, 2) * 0.1);
        if (weight > best) {
          reason = `Because you explored ${from.title}`;
          best = weight;
        }
      }
      for (const activity of p.activities) {
        const id = learningRecommendationIds[activity.id.split(":")[0]];
        const from = getRecommendationEntry(id);
        if (!from || from.id === entry.id) continue;
        const overlap = entry.interests.filter((i) =>
          from.interests.includes(i),
        ).length;
        const weight = related(from, entry) ? 38 : overlap ? 18 + overlap : 0;
        score += weight;
        if (weight > best) {
          reason = `After your ${activity.id.endsWith(":quiz") ? "quiz" : "flashcards"} on ${from.title}`;
          best = weight;
        }
      }
      if (p.visits.some((v) => v.id === entry.id)) score -= 35;
      return {
        entry,
        score,
        reason,
        ...recommendationDestination(entry, learning),
      };
    })
    .sort((a, b) => b.score - a.score || a.entry.id.localeCompare(b.entry.id));
  // Round-robin across categories: related content should not become a wall of paintings.
  if (options.category) return ranked;
  const queues = recommendationCategories.map((category) =>
    ranked.filter((r) => r.entry.category === category),
  );
  queues.sort((a, b) => (b[0]?.score ?? -1) - (a[0]?.score ?? -1));
  const output: RecommendedDiscovery[] = [];
  while (queues.some((q) => q.length))
    for (const queue of queues) {
      const next = queue.shift();
      if (next) output.push(next);
    }
  return output;
}
export function nextLearningActivities(
  p: RecommendationProfile,
  learning: LearningState,
) {
  return learningTopics
    .filter((topic) => {
      const id = learningRecommendationIds[topic.id];
      const reward = rewardForHref(topic.href);
      return (
        learning.explored.includes(topic.id) &&
        p.visits.some((v) => v.id === id) &&
        (!reward || rewardUnlocked(learning, reward.id)) &&
        learning.completions.filter((c) => c.id.startsWith(`${topic.id}:`))
          .length < 2
      );
    })
    .slice(0, 3);
}
