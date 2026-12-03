import { describe, expect, it } from "vitest";
import { dunkirkStory as story, roleplayImages } from "@/content/roleplay";
import {
  availableChoices,
  choose,
  emptyProgress,
  initialRun,
  readProgress,
  relationshipText,
  replay,
  rewind,
  type Decision,
} from "@/lib/roleplay";

function explore() {
  // Reproducible path exploration supplies a complete witness for every ending.
  let seed = 90210;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const witnesses = new Map<string, Decision[]>(),
    visited = new Set<string>();
  for (let attempt = 0; attempt < 25000; attempt++) {
    let run = initialRun(story);
    for (let depth = 0; depth < 60; depth++) {
      visited.add(run.scene);
      if (story.scenes[run.scene].ending) {
        if (!witnesses.has(run.scene)) witnesses.set(run.scene, run.decisions);
        break;
      }
      const choices = availableChoices(story, run);
      if (!choices.length) throw Error(`Dead end at ${run.scene}`);
      const next = choose(
        story,
        run,
        choices[Math.floor(random() * choices.length)].id,
      );
      if (next === run) throw Error(`Invalid transition at ${run.scene}`);
      run = next;
    }
    if (
      witnesses.size === 9 &&
      visited.size === Object.keys(story.scenes).length
    )
      break;
  }
  return { witnesses, visited };
}
const paths = explore();
describe("historical narrative engine", () => {
  it("has complete playable routes to every intended ending, without orphan scenes", () => {
    const endings = Object.values(story.scenes)
      .filter((s) => s.ending)
      .map((s) => s.id)
      .sort();
    expect([...paths.witnesses.keys()].sort()).toEqual(endings);
    expect([...paths.visited].sort()).toEqual(Object.keys(story.scenes).sort());
    for (const [ending, decisions] of paths.witnesses) {
      const run = replay(story, decisions);
      expect(run.scene).toBe(ending);
      expect(run.decisions).toEqual(decisions);
      expect(availableChoices(story, run)).toEqual([]);
    }
  });
  it("makes earlier decisions open different routes and change relationships", () => {
    let leader = choose(story, initialRun(story), "scout");
    leader = choose(story, leader, "sleep");
    leader = choose(story, leader, "orders");
    leader = choose(story, leader, "runner");
    expect(availableChoices(story, leader).map((c) => c.id)).toContain("pair");
    const loyal = choose(story, leader, "pair");
    expect(availableChoices(story, loyal).map((c) => c.id)).toContain(
      "stretcher",
    );
    const helped = choose(story, loyal, "stretcher"),
      abandoned = choose(story, loyal, "leave");
    expect(helped.status.tom).toBe("wounded");
    expect(abandoned.status.tom).toBe("separated");
    expect(relationshipText(helped, "tom")).not.toBe(
      relationshipText(abandoned, "tom"),
    );
    expect(choose(story, initialRun(story), "stretcher")).toEqual(
      initialRun(story),
    );
  });
  it("restores a save by replaying valid decisions and rejects forged stats or paths", () => {
    const decisions = paths.witnesses.get("end-home")!;
    const save = { ...emptyProgress(story), decisions };
    expect(readProgress(story, JSON.stringify(save)).decisions).toEqual(
      decisions,
    );
    expect(readProgress(story, "{broken")).toEqual(emptyProgress(story));
    expect(
      readProgress(story, JSON.stringify({ ...save, experience: "wrong" })),
    ).toEqual(emptyProgress(story));
    const forged = readProgress(
      story,
      JSON.stringify({
        ...save,
        decisions: [{ scene: "orders", choice: "hide" }],
        stats: { condition: 999 },
        inspections: ["farm:secret"],
        talks: [{ scene: "farm", person: "claire", topic: "help" }],
      }),
    );
    expect(forged.decisions).toEqual([]);
    expect(forged.inspections).toEqual([]);
    expect(forged.talks).toEqual([]);
  });
  it("rewinds without leaking knowledge or conversations from a future branch", () => {
    const decisions = paths.witnesses.get("end-desertion")!;
    const progress = readProgress(
      story,
      JSON.stringify({
        ...emptyProgress(story),
        decisions,
        inspections: ["billet:letter"],
        talks: [{ scene: "farm", person: "claire", topic: "help" }],
        reflection: "A thought",
      }),
    );
    const rewound = rewind(story, progress, 1);
    expect(replay(story, rewound.decisions).scene).toBe("billet");
    expect(rewound.talks).toEqual([]);
    expect(rewound.reflection).toBe("");
    expect(rewound.decisions).toHaveLength(1);
  });
  it("provides only valid asset references and routes", () => {
    for (const scene of Object.values(story.scenes)) {
      expect(roleplayImages[scene.image]).toBeDefined();
      for (const c of scene.choices)
        for (const id of typeof c.to === "string"
          ? [c.to]
          : c.to.map((r) => r.to))
          expect(story.scenes[id]).toBeDefined();
    }
    expect(
      Object.values(story.scenes).filter((s) => !s.ending).length,
    ).toBeGreaterThanOrEqual(20);
  });
});
