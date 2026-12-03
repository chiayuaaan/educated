/** A deterministic narrative engine. Saves contain decisions, never trusted stats. */
export type Stat =
  | "condition"
  | "morale"
  | "loyalty"
  | "reputation"
  | "leadership"
  | "supplies"
  | "delay"
  | "disobedience";
export type PersonId = "tom" | "harris" | "claire" | "edith";
export type Condition =
  | { stat: Stat; min?: number; max?: number }
  | { relation: PersonId; min?: number; max?: number }
  | { flag: string; value?: boolean }
  | { all: Condition[] }
  | { any: Condition[] }
  | { not: Condition };
export type Effect = {
  stats?: Partial<Record<Stat, number>>;
  relations?: Partial<Record<PersonId, number>>;
  flags?: string[];
  status?: Partial<
    Record<PersonId, "with-you" | "separated" | "wounded" | "safe">
  >;
};
export type Route = string | { to: string; when?: Condition }[];
export type Choice = {
  id: string;
  label: string;
  detail: string;
  consequence: string;
  effect?: Effect;
  when?: Condition;
  unavailable?: string;
  to: Route;
};
export type Inspection = {
  id: string;
  label: string;
  text: string;
  source?: string;
  x: number;
  y: number;
};
export type Scene = {
  id: string;
  chapter: number;
  title: string;
  date: string;
  place: string;
  map: string;
  image: string;
  alt: string;
  atmosphere?: "rain" | "sea" | "room";
  narrative: string;
  variations?: { when: Condition; text: string }[];
  npc?: PersonId;
  dialogue?: string;
  inspections?: Inspection[];
  choices: Choice[];
  enter?: { when?: Condition; effect: Effect }[];
  ending?: { tone: string; context: string; question: string };
};
export type Person = {
  id: PersonId;
  name: string;
  role: string;
  image: string;
  description: string;
  topics: {
    id: string;
    label: string;
    answer: string;
    variations?: { when: Condition; text: string }[];
  }[];
};
export type Story = {
  id: string;
  start: string;
  scenes: Record<string, Scene>;
  people: Person[];
  initial: Run["stats"];
};
export type Decision = { scene: string; choice: string };
export type Run = {
  scene: string;
  stats: Record<Stat, number>;
  relations: Record<PersonId, number>;
  flags: string[];
  status: Record<PersonId, "with-you" | "separated" | "wounded" | "safe">;
  decisions: Decision[];
  visited: string[];
  consequence: string;
};
export type Progress = {
  version: 1;
  experience: string;
  decisions: Decision[];
  inspections: string[];
  talks: { scene: string; person: PersonId; topic: string }[];
  reflection: string;
  playback?: { scene: string; beat: number };
};
export const roleplayStorageKey = "educated:roleplay:dunkirk:v1";
export function meets(run: Run, condition?: Condition): boolean {
  if (!condition) return true;
  if ("all" in condition) return condition.all.every((c) => meets(run, c));
  if ("any" in condition) return condition.any.some((c) => meets(run, c));
  if ("not" in condition) return !meets(run, condition.not);
  if ("flag" in condition)
    return run.flags.includes(condition.flag) === (condition.value ?? true);
  const value =
    "stat" in condition
      ? run.stats[condition.stat]
      : run.relations[condition.relation];
  return (
    value >= (condition.min ?? -Infinity) &&
    value <= (condition.max ?? Infinity)
  );
}
function apply(run: Run, effect?: Effect): Run {
  if (!effect) return run;
  const stats = { ...run.stats },
    relations = { ...run.relations };
  for (const [key, change] of Object.entries(effect.stats ?? {}))
    stats[key as Stat] = Math.max(0, Math.min(12, stats[key as Stat] + change));
  for (const [key, change] of Object.entries(effect.relations ?? {}))
    relations[key as PersonId] = Math.max(
      -6,
      Math.min(12, relations[key as PersonId] + change),
    );
  return {
    ...run,
    stats,
    relations,
    flags: [...new Set([...run.flags, ...(effect.flags ?? [])])],
    status: { ...run.status, ...effect.status },
  };
}
export function initialRun(story: Story): Run {
  return enter(story, {
    scene: story.start,
    stats: { ...story.initial },
    relations: { tom: 0, harris: 0, claire: 0, edith: 0 },
    flags: [],
    status: {
      tom: "with-you",
      harris: "with-you",
      claire: "separated",
      edith: "separated",
    },
    decisions: [],
    visited: [story.start],
    consequence: "",
  });
}
function enter(story: Story, run: Run) {
  return (story.scenes[run.scene].enter ?? []).reduce(
    (current, entry) =>
      meets(current, entry.when) ? apply(current, entry.effect) : current,
    run,
  );
}
export function availableChoices(story: Story, run: Run) {
  return story.scenes[run.scene].choices.filter((choice) =>
    meets(run, choice.when),
  );
}
export function choose(story: Story, run: Run, id: string): Run {
  const choice = availableChoices(story, run).find((c) => c.id === id);
  if (!choice) return run;
  const changed = apply(run, choice.effect);
  const to =
    typeof choice.to === "string"
      ? choice.to
      : choice.to.find((route) => meets(changed, route.when))?.to;
  if (!to || !story.scenes[to]) return run;
  return enter(story, {
    ...changed,
    scene: to,
    consequence: choice.consequence,
    decisions: [...run.decisions, { scene: run.scene, choice: id }],
    visited: [...run.visited, to],
  });
}
export function replay(story: Story, decisions: Decision[]): Run {
  let run = initialRun(story);
  for (const decision of decisions.slice(0, 80)) {
    if (decision.scene !== run.scene) break;
    const next = choose(story, run, decision.choice);
    if (next === run) break;
    run = next;
  }
  return run;
}
export function emptyProgress(story: Story): Progress {
  return {
    version: 1,
    experience: story.id,
    decisions: [],
    inspections: [],
    talks: [],
    reflection: "",
  };
}
export function readProgress(story: Story, raw: string | null): Progress {
  const empty = emptyProgress(story);
  if (!raw || raw.length > 80_000) return empty;
  try {
    const input: unknown = JSON.parse(raw);
    if (!input || typeof input !== "object") return empty;
    const data = input as Partial<Progress>;
    if (
      data.version !== 1 ||
      data.experience !== story.id ||
      !Array.isArray(data.decisions)
    )
      return empty;
    const decisions = data.decisions.filter(
      (d) => d && typeof d.scene === "string" && typeof d.choice === "string",
    );
    const run = replay(story, decisions);
    const inspectable = new Set(
      run.visited.flatMap((id) =>
        (story.scenes[id].inspections ?? []).map((item) => `${id}:${item.id}`),
      ),
    );
    return {
      ...empty,
      decisions: run.decisions,
      inspections: Array.isArray(data.inspections)
        ? [
            ...new Set(
              data.inspections.filter(
                (id) => typeof id === "string" && inspectable.has(id),
              ),
            ),
          ].slice(0, 100)
        : [],
      talks: Array.isArray(data.talks)
        ? data.talks
            .filter(
              (t) =>
                t &&
                run.visited.includes(t.scene) &&
                story.scenes[t.scene].npc === t.person &&
                story.people
                  .find((p) => p.id === t.person)
                  ?.topics.some((topic) => topic.id === t.topic),
            )
            .slice(-100)
        : [],
      reflection:
        typeof data.reflection === "string"
          ? data.reflection.slice(0, 2000)
          : "",
      ...(data.playback &&
      data.playback.scene === run.scene &&
      Number.isInteger(data.playback.beat) &&
      data.playback.beat >= 0 &&
      data.playback.beat <= 100
        ? { playback: { scene: run.scene, beat: data.playback.beat } }
        : {}),
    };
  } catch {
    return empty;
  }
}
export function rewind(
  story: Story,
  progress: Progress,
  count: number,
): Progress {
  const run = replay(story, progress.decisions.slice(0, Math.max(0, count)));
  return readProgress(
    story,
    JSON.stringify({
      ...progress,
      decisions: run.decisions,
      reflection: "",
      playback: undefined,
      inspections: progress.inspections.filter((id) =>
        run.visited.some((scene) => id.startsWith(`${scene}:`)),
      ),
      talks: progress.talks.filter((t) => run.visited.includes(t.scene)),
    }),
  );
}
export function sceneText(scene: Scene, run: Run) {
  return (
    scene.variations?.find((v) => meets(run, v.when))?.text ?? scene.narrative
  );
}
export function relationshipText(run: Run, id: PersonId) {
  if (run.status[id] === "separated")
    return run.flags.includes(`met-${id}`)
      ? "Separated. You do not know what happened next."
      : "Not yet encountered.";
  const value = run.relations[id];
  const feeling =
    value >= 4
      ? "Trusts your judgement; speaks to you without hesitation."
      : value >= 1
        ? "Has begun to rely on you, though doubts remain."
        : value < 0
          ? "Keeps a distance after what happened."
          : "Still learning what to make of you.";
  return `${run.status[id] === "wounded" ? "Wounded. " : run.status[id] === "safe" ? "Reached safety. " : "With you. "}${feeling}`;
}
