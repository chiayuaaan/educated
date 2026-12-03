import { describe, expect, it } from "vitest";
import { dunkirkStory as story } from "@/content/roleplay";
import {
  roleplayConversations,
  stageForScene,
} from "@/content/roleplay-staging";
import {
  dialogueChunks,
  sceneDialogue,
  sceneNeedsChoice,
} from "@/lib/roleplay-presentation";
import {
  emptyProgress,
  initialRun,
  readProgress,
  rewind,
} from "@/lib/roleplay";
describe("visual-novel presentation", () => {
  it("keeps the text in order while dividing narration into reading-sized lines", () => {
    const text =
      "The road is quiet. Nobody tells you how long the quiet will last. You wait.";
    expect(dialogueChunks(text, 35).join(" ")).toBe(text);
    const run = initialRun(story),
      scene = story.scenes.orders;
    const beats = sceneDialogue(scene, run, roleplayConversations.orders);
    expect(beats.some((b) => b.speaker === "tom")).toBe(true);
    expect(beats.some((b) => b.speaker === "harris")).toBe(true);
    expect(
      beats
        .filter((b) => b.speaker === "narrator")
        .map((b) => b.text)
        .join(" "),
    ).toBe(scene.narrative);
    expect(sceneNeedsChoice(scene, run)).toBe(true);
    expect(sceneNeedsChoice(story.scenes.channel, run)).toBe(false);
  });
  it("uses environmental backgrounds behind the foreground cast", () => {
    const run = initialRun(story);
    expect(stageForScene(story.scenes.orders, run).actors).toEqual([
      "tom",
      "harris",
    ]);
    expect(stageForScene(story.scenes["headquarters"], run).background).toBe(
      "billet",
    );
    expect(stageForScene(story.scenes["end-home"], run).actors).toEqual([]);
  });
  it("accepts old saves and only restores playback for the current scene", () => {
    const old = emptyProgress(story);
    expect(readProgress(story, JSON.stringify(old))).toEqual(old);
    const saved = { ...old, playback: { scene: "orders", beat: 2 } };
    expect(readProgress(story, JSON.stringify(saved)).playback?.beat).toBe(2);
    expect(
      readProgress(
        story,
        JSON.stringify({ ...old, playback: { scene: "channel", beat: 2 } }),
      ).playback,
    ).toBeUndefined();
    expect(
      readProgress(
        story,
        JSON.stringify({ ...old, playback: { scene: "orders", beat: 999 } }),
      ).playback,
    ).toBeUndefined();
    expect(rewind(story, saved, 0).playback).toBeUndefined();
  });
});
