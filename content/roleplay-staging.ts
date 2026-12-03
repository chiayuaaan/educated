import type { PersonId, Run, Scene } from "@/lib/roleplay";
import type { DialogueBeat } from "@/lib/roleplay-presentation";

export const roleplayConversations: Record<string, DialogueBeat[]> = {
  orders: [
    {
      speaker: "tom",
      text: "He says ‘keep together’ as if the road has any interest in helping us do that.",
    },
    {
      speaker: "harris",
      text: "It is the one thing I can ask of you that still makes sense. Tell me before you go anywhere.",
    },
    {
      speaker: "daniel",
      text: "The column has stopped. For a moment, there is something I can decide for myself.",
    },
  ],
  billet: [
    { speaker: "daniel", text: "Do you think a letter would get through?" },
    {
      speaker: "tom",
      text: "I don’t know. Write it anyway. Someone at home should have something in your own handwriting.",
    },
  ],
  civilian: [
    {
      speaker: "daniel",
      text: "How far is the pump? I can’t promise the column will wait.",
    },
    {
      speaker: "claire",
      text: "I’m not asking you to promise for the column. I’m asking what you can do.",
    },
  ],
  headquarters: [
    { speaker: "daniel", text: "Does anybody know where the road ends?" },
    {
      speaker: "harris",
      text: "The coast. After that, I have no answer I can give you honestly.",
    },
  ],
  bridge: [
    {
      speaker: "tom",
      text: "If the next party never comes, how do we know when to leave?",
    },
    {
      speaker: "harris",
      text: "You don’t. That is the difficulty. I need your judgement as well as your obedience.",
    },
  ],
  wounded: [
    {
      speaker: "daniel",
      text: "You’ve been saying ‘a minute’ since the last turning.",
    },
    {
      speaker: "tom",
      text: "Then stop asking me to make it sound better. I can’t put weight on it.",
    },
  ],
  "aid-post": [
    { speaker: "daniel", text: "There are people here who need you more." },
    {
      speaker: "edith",
      text: "And you think that makes your foot stop hurting? Let me decide what help I can offer.",
    },
  ],
  "after-aid": [
    {
      speaker: "tom",
      text: "I kept looking back. That was the worst of it. Not knowing whether you were coming.",
      when: { flag: "tom-abandoned" },
    },
    {
      speaker: "daniel",
      text: "There is an answer he deserves. I don’t know if I can say it properly.",
    },
  ],
  dispatch: [
    { speaker: "daniel", text: "Tom still needs someone beside him." },
    {
      speaker: "harris",
      text: "So do those men. I cannot make that a comfortable choice for you.",
    },
  ],
  queue: [
    {
      speaker: "daniel",
      text: "I thought seeing the sea would feel different.",
    },
    {
      speaker: "tom",
      text: "So did I. It’s still an awfully long way to the other side.",
    },
  ],
  dover: [
    {
      speaker: "daniel",
      text: "I thought I would know what to say when we got here.",
    },
    {
      speaker: "edith",
      text: "You can start with what happened. The parts you don’t know can stay that way.",
    },
  ],
};

export function stageForScene(
  scene: Scene,
  run: Run,
): { background: string; actors: PersonId[] } {
  if (scene.ending) return { background: scene.image, actors: [] };
  let background = scene.image;
  if (scene.image === "harris") background = "billet";
  if (scene.image === "claire") background = "village";
  if (scene.image === "tom")
    background = scene.id === "queue" ? "beach" : "aid";
  if (scene.image === "edith") background = "aid";
  let actors: PersonId[] = scene.npc ? [scene.npc] : [];
  if (["orders", "bridge"].includes(scene.id)) actors = ["tom", "harris"];
  if (scene.id === "aid-post" && run.flags.includes("helped-tom"))
    actors = ["tom", "edith"];
  return { background, actors };
}
