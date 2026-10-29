import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { learningTopics } from "@/content/learning";
import {
  getRecommendationEntry,
  learningRecommendationIds,
  recommendationCategories,
  recommendationEntries,
  recommendationForPath,
} from "@/content/recommendations";
import { completeLearning, emptyLearningState } from "@/lib/learning";
import {
  RECOMMENDATIONS_KEY,
  emptyRecommendationProfile,
  importLearningSignals,
  nextLearningActivities,
  readRecommendationProfile,
  recommendationDestination,
  recommendDiscoveries,
  recordRecommendationVisit,
} from "@/lib/recommendations";
const now = 1_800_000_000_000;
describe("personalised learning recommendations", () => {
  it("has unique trusted entries, real local images and only completed internal routes", () => {
    expect(new Set(recommendationEntries.map((e) => e.id)).size).toBe(
      recommendationEntries.length,
    );
    for (const e of recommendationEntries) {
      expect(e.interests.length).toBeGreaterThan(0);
      if (e.image)
        expect(existsSync(join(process.cwd(), "public", e.image))).toBe(true);
      if (e.external) {
        expect(new URL(e.href).protocol).toBe("https:");
        expect(e.category).toBe("Museums");
      } else if (
        e.href.startsWith("/people/") &&
        !e.href.startsWith("/people?")
      )
        expect([
          "/people/marie-curie",
          "/people/donald-trump",
          "/people/isaac-newton",
        ]).toContain(e.href);
      expect(e.id).not.toBe("person:adolf-hitler");
      for (const id of e.related)
        expect(getRecommendationEntry(id)).toBeDefined();
    }
    for (const topic of learningTopics)
      expect(
        getRecommendationEntry(learningRecommendationIds[topic.id]),
      ).toBeDefined();
    expect(RECOMMENDATIONS_KEY).toBe("educated:recommendations:v1");
  });
  it("gives new visitors a diverse, honest cold start", () => {
    const result = recommendDiscoveries(
      emptyRecommendationProfile(),
      emptyLearningState(),
      { now },
    );
    expect(new Set(result.slice(0, 5).map((r) => r.entry.category)).size).toBe(
      5,
    );
    expect(result.every((r) => r.reason.includes("starting point"))).toBe(true);
    for (const category of recommendationCategories) {
      const filtered = recommendDiscoveries(
        emptyRecommendationProfile(),
        emptyLearningState(),
        { category, now },
      );
      expect(filtered.length).toBeGreaterThan(0);
      expect(filtered.every((r) => r.entry.category === category)).toBe(true);
    }
  });
  it("changes suggestions using explicit interests, without inventing personal attributes", () => {
    const p = {
      ...emptyRecommendationProfile(),
      interests: ["space" as const],
    };
    const top = recommendDiscoveries(p, emptyLearningState(), {
      category: "Events",
      now,
    })[0];
    expect(top.entry.id).toBe("event:apollo-11");
    expect(top.reason).toContain("your interest in space");
    expect(
      recommendDiscoveries(p, emptyLearningState(), {
        category: "Museums",
        now,
      })[0].entry.id,
    ).toBe("museum:science");
  });
  it("connects related content and museum provenance with an exact explanation", () => {
    const p = recordRecommendationVisit(
      emptyRecommendationProfile(),
      "artwork:the-bedroom",
      now,
    );
    const r = recommendDiscoveries(p, emptyLearningState(), {
      category: "Museums",
      now,
    });
    expect(r[0].entry.id).toBe("museum:aic");
    expect(r[0].reason).toBe("Because you explored The Bedroom");
    const art = recommendDiscoveries(p, emptyLearningState(), {
      category: "Artwork",
      now,
    });
    expect(art[0].entry.id).not.toBe("artwork:the-bedroom");
  });
  it("uses completed quizzes and flashcards, not just clicks", () => {
    let learning = { ...emptyLearningState(), explored: ["curie"] };
    learning = completeLearning(
      learning,
      "curie",
      "quiz",
      [1, 0, 2],
      now - 10,
    ).state;
    const p = importLearningSignals(emptyRecommendationProfile(), learning);
    expect(p.activities).toHaveLength(1);
    expect(p.visits[0].at).toBe(0); // Old progress does not invent a visit date.
    const science = recommendDiscoveries(p, learning, {
      category: "Museums",
      now,
    })[0];
    expect(science.entry.id).toBe("museum:science");
    expect(science.reason).toBe("After your quiz on Marie Curie");
    expect(importLearningSignals(p, learning)).toBe(p);
    expect(nextLearningActivities(p, learning)[0].id).toBe("curie");
    learning = completeLearning(
      learning,
      "curie",
      "cards",
      ["elements", "method", "xray"],
      now,
    ).state;
    expect(nextLearningActivities(p, learning)).toHaveLength(0);
  });
  it("honours pause, visit deduplication and reset without importing old progress again", () => {
    const base = emptyRecommendationProfile();
    expect(recordRecommendationVisit(base, "unknown", now)).toBe(base);
    const seen = recordRecommendationVisit(base, "person:marie-curie", now);
    expect(
      recordRecommendationVisit(seen, "person:marie-curie", now + 500),
    ).toBe(seen);
    expect(
      recordRecommendationVisit(seen, "person:marie-curie", now + 31 * 60_000)
        .visits[0].count,
    ).toBe(2);
    const paused = { ...seen, tracking: false };
    expect(recordRecommendationVisit(paused, "event:apollo-11", now)).toBe(
      paused,
    );
    const learning = completeLearning(
      { ...emptyLearningState(), explored: ["curie"] },
      "curie",
      "quiz",
      [1, 0, 2],
      now - 10,
    ).state;
    expect(importLearningSignals(paused, learning)).toBe(paused);
    const reset = { ...base, baselineImported: true, resetAt: now };
    expect(importLearningSignals(reset, learning)).toBe(reset);
  });
  it("keeps bonus rewards gated and updates their links immediately after unlocking", () => {
    const e = getRecommendationEntry("person:isaac-newton")!;
    expect(recommendationDestination(e, emptyLearningState())).toEqual({
      href: "/collection?focus=newton-study",
      locked: true,
    });
    const owned = {
      ...emptyLearningState(),
      purchases: [{ id: "newton-study", at: now }],
    };
    expect(recommendationDestination(e, owned)).toEqual({
      href: "/people/isaac-newton",
      locked: false,
    });
    expect(recommendationForPath("/people/isaac-newton")?.id).toBe(e.id);
    expect(recommendationForPath("/people/nonexistent")).toBeUndefined();
    expect(recommendationForPath("/people")).toBeUndefined();
  });
  it("respects hidden items and validates persisted input, including URLs and duplicates", () => {
    const p = {
      ...emptyRecommendationProfile(),
      dismissed: ["person:marie-curie"],
    };
    expect(
      recommendDiscoveries(p, emptyLearningState()).some(
        (r) => r.entry.id === "person:marie-curie",
      ),
    ).toBe(false);
    expect(
      readRecommendationProfile(
        JSON.stringify({ ...p, saved: ["https://evil.example"] }),
      ),
    ).toEqual(emptyRecommendationProfile());
    expect(readRecommendationProfile("{")).toEqual(
      emptyRecommendationProfile(),
    );
    expect(readRecommendationProfile("x".repeat(60_001))).toEqual(
      emptyRecommendationProfile(),
    );
    expect(
      readRecommendationProfile(
        JSON.stringify({
          ...p,
          interests: ["art", "art"],
          saved: ["museum:met", "museum:met"],
        }),
      ).saved,
    ).toEqual(["museum:met"]);
    expect(
      readRecommendationProfile(
        JSON.stringify({ ...p, chat: "private message" }),
      ),
    ).toEqual(emptyRecommendationProfile());
  });
});
