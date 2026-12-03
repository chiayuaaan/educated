import {
  meets,
  sceneText,
  type Condition,
  type PersonId,
  type Run,
  type Scene,
} from "./roleplay";

export type DialogueBeat = {
  speaker: PersonId | "narrator" | "daniel";
  text: string;
  when?: Condition;
};

/** Reading-sized lines for click-to-advance playback; never changes story choices. */
export function dialogueChunks(text: string, limit = 200): string[] {
  const sentences = text
    .trim()
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const sentence of sentences) {
    if (current && current.length + sentence.length + 1 > limit) {
      lines.push(current);
      current = "";
    }
    current = current ? `${current} ${sentence}` : sentence;
  }
  if (current) lines.push(current);
  return lines;
}
export function sceneDialogue(
  scene: Scene,
  run: Run,
  conversation: DialogueBeat[] = [],
): DialogueBeat[] {
  const beats: DialogueBeat[] = [];
  if (run.consequence && !scene.ending)
    beats.push({ speaker: "narrator", text: run.consequence });
  beats.push(
    ...dialogueChunks(sceneText(scene, run)).map((text) => ({
      speaker: "narrator" as const,
      text,
    })),
  );
  if (scene.npc && scene.dialogue)
    beats.push({ speaker: scene.npc, text: scene.dialogue });
  for (const line of conversation.filter((line) => meets(run, line.when)))
    beats.push(...dialogueChunks(line.text).map((text) => ({ ...line, text })));
  return beats;
}
export function sceneNeedsChoice(scene: Scene, run: Run) {
  return scene.choices.filter((c) => meets(run, c.when)).length > 1;
}
