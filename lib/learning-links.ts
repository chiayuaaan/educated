import type { LearningTopic } from "@/content/learning";
export function readPrefilledQuestion() {
  if (typeof window === "undefined") return "";
  const question = new URLSearchParams(window.location.search).get("ask") ?? "";
  return question.trim().slice(0, 600);
}
export function explanationLink(topic: LearningTopic, prompt: string) {
  return ["curie", "blitz", "wave"].includes(topic.id)
    ? `${topic.href}?ask=${encodeURIComponent(`Please explain this question: ${prompt}`)}`
    : topic.href;
}
