// @vitest-environment node
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  personalityAxes,
  personalityProfiles,
  personalityQuestions,
} from "@/content/personality";
import { getDiscussionParticipant } from "@/content/discussion";
import {
  cleanPersonalityDraft,
  emptyPersonalityDraft,
  personalityBreakdown,
  personalityMatch,
  personalitySharePath,
  scorePersonality,
  sharedPersonalityResult,
  type PersonalityBins,
} from "@/lib/personality";

describe("notable-person matching", () => {
  it("has sixteen unique, balanced questions and eight illustrated, attributed match profiles", () => {
    expect(personalityQuestions).toHaveLength(16);
    expect(new Set(personalityQuestions.map((q) => q.id)).size).toBe(16);
    for (const axis of personalityAxes) {
      const questions = personalityQuestions.filter((q) => q.axis === axis.id);
      expect(questions).toHaveLength(4);
      expect(questions.filter((q) => q.direction === 1)).toHaveLength(2);
      expect(questions.filter((q) => q.direction === -1)).toHaveLength(2);
    }
    expect(personalityProfiles).toHaveLength(8);
    for (const profile of personalityProfiles) {
      const person = getDiscussionParticipant(profile.id);
      expect(person).toBeDefined();
      expect(person?.contextOnly).not.toBe(true);
      expect(profile.source.href).toMatch(/^https:\/\//);
      expect(profile.id).not.toMatch(/hitler|trump/);
      for (const item of profile.recommendations)
        expect(item.href).toMatch(
          /^\/(people|artwork|events|discover)(\/|\?|$)/,
        );
      for (const axis of personalityAxes) {
        expect(profile.targets[axis.id]).toBeGreaterThanOrEqual(0);
        expect(profile.targets[axis.id]).toBeLessThanOrEqual(100);
        expect(profile.connections[axis.id].length).toBeGreaterThan(30);
      }
    }
    for (const file of ["discussion-seated-v1.webp", "politicians-zine-v2.png"])
      expect(
        existsSync(join(process.cwd(), "public/illustrations", file)),
      ).toBe(true);
  });
  it("reverse-scores questions and lets either pole reach 100%", () => {
    expect(
      scorePersonality(personalityQuestions.map((q) => q.direction * 2)),
    ).toEqual([16, 16, 16, 16]);
    expect(
      scorePersonality(personalityQuestions.map((q) => q.direction * -2)),
    ).toEqual([0, 0, 0, 0]);
    expect(scorePersonality(Array(16).fill(0))).toEqual([8, 8, 8, 8]);
    expect(scorePersonality(Array(16).fill(2))).toEqual([8, 8, 8, 8]);
    expect(scorePersonality([2, 2])).toBeNull();
    expect(scorePersonality(Array(16).fill(null))).toBeNull();
    expect(scorePersonality(Array(16).fill("2"))).toBeNull();
    expect(scorePersonality(Array(16).fill(9))).toBeNull();
  });
  it("rounds complementary percentages without a 99% or 101% total", () => {
    for (let value = 0; value <= 16; value++) {
      for (const axis of personalityBreakdown([value, value, value, value])) {
        expect(axis.leftPercent + axis.rightPercent).toBe(100);
        expect(axis.exact).toBe(value * 6.25);
      }
    }
    expect(
      personalityBreakdown([8, 8, 8, 8]).every(
        (a) => a.dominantLabel === "Balanced",
      ),
    ).toBe(true);
  });
  it("makes every profile reachable and yields stable, distinct results", () => {
    const outputs = new Set<string>();
    for (const profile of personalityProfiles) {
      const bins = personalityAxes.map((a) =>
        Math.round(profile.targets[a.id] / 6.25),
      ) as PersonalityBins;
      expect(personalityMatch(bins).profile.id).toBe(profile.id);
      outputs.add(personalityMatch(bins).profile.id);
      expect(personalityMatch(bins)).toEqual(personalityMatch(bins));
    }
    expect(outputs.size).toBe(8);
    const balanced = personalityMatch([8, 8, 8, 8]);
    expect(balanced.balanced).toBe(true);
    expect(balanced.reasons).toHaveLength(3);
    expect(balanced.others).toHaveLength(2);
  });
  it("shares only four bounded score values and rejects malformed or unsupported links", () => {
    const bins: PersonalityBins = [12, 4, 14, 10];
    const url = new URL(personalitySharePath(bins), "https://example.test");
    expect([...url.searchParams.keys()]).toEqual(["v", "p"]);
    const restored = sharedPersonalityResult(
      Object.fromEntries(url.searchParams),
    );
    expect(restored).toEqual({ status: "shared", bins });
    if (restored.status === "shared")
      expect(personalityMatch(restored.bins).profile.id).toBe(
        personalityMatch(bins).profile.id,
      );
    expect(sharedPersonalityResult({})).toEqual({ status: "none" });
    for (const params of [
      { v: "2", p: "1.2.3.4" },
      { v: "1", p: "17.2.3.4" },
      { v: "1", p: "-1.2.3.4" },
      { v: "1", p: "1.2.3" },
      { v: "1", p: "1.5.2.3.4" },
      { v: "1", p: "NaN.2.3.4" },
      { v: "1", p: "<script>" },
      { p: "1.2.3.4" },
      { v: "1", p: ["1.2.3.4", "4.3.2.1"] },
      { v: ["1", "1"], p: "1.2.3.4" },
    ])
      expect(sharedPersonalityResult(params).status).toBe("invalid");
  });
  it("cleans damaged drafts and does not let a restored step skip unanswered questions", () => {
    expect(cleanPersonalityDraft({ version: 2 })).toEqual(
      emptyPersonalityDraft(),
    );
    const draft = {
      ...emptyPersonalityDraft(),
      started: true,
      step: 15,
      answers: [0, ...Array(15).fill(null)],
    };
    expect(cleanPersonalityDraft(draft).step).toBe(1);
    expect(
      cleanPersonalityDraft({ ...draft, answers: Array(16).fill(4) }),
    ).toEqual(emptyPersonalityDraft());
    expect(
      cleanPersonalityDraft({ ...draft, answers: Array(16).fill(0) }).step,
    ).toBe(15);
  });
});
