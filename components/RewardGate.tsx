"use client";
import Link from "next/link";
import { type ReactNode, useEffect } from "react";
import { learningRewards, getLearningTopic } from "@/content/learning";
import { rewardUnlocked } from "@/lib/learning";
import { useLearning } from "./LearningProvider";
import { WorldNav } from "./WorldNav";
import { RewardIcon, LearningImage } from "./LearningArt";
export function RewardGate({
  id,
  children,
}: {
  id: string;
  children: ReactNode;
}) {
  const { state, ready } = useLearning(),
    reward = learningRewards.find((r) => r.id === id);
  if (!reward || rewardUnlocked(state, id)) return <>{children}</>;
  return (
    <main className="learn-shell">
      <WorldNav inline />
      <section className="learn-lock">
        <RewardIcon kind="key" />
        <p className="learn-eyebrow">A BONUS DISCOVERY</p>
        <h1>{reward.title}</h1>
        <div className={`learn-lock__art learn-tone--${reward.color}`}>
          <LearningImage image={reward.image} title={reward.title} />
        </div>
        <p>
          {ready
            ? "A little learning opens a new door. Earn diamonds with quizzes and flashcards, then unlock this discovery in your collection."
            : "Checking your collection…"}
        </p>
        <Link className="learn-button" href={`/collection?focus=${id}`}>
          <RewardIcon /> {reward.cost} diamonds · View collection ↗
        </Link>
        <Link className="learn-text-link" href="/learn">
          Find an activity instead →
        </Link>
      </section>
    </main>
  );
}
export function TopicActivity({
  topicId,
  compact = false,
}: {
  topicId: string;
  compact?: boolean;
}) {
  const { ready, state, explore } = useLearning(),
    topic = getLearningTopic(topicId);
  useEffect(() => {
    if (ready) explore(topicId);
  }, [ready, explore, topicId]);
  if (!topic) return null;
  const count = state.completions.filter((c) =>
    c.id.startsWith(`${topicId}:`),
  ).length;
  return (
    <Link
      className={`topic-activity ${compact ? "is-compact" : ""}`}
      href={`/learn/${topicId}`}
    >
      <RewardIcon kind={count === 2 ? "star" : "cards"} />
      <span>
        {count === 2
          ? "Activities complete · Practice again"
          : "Quiz & flashcards"}
        <small>
          {count === 2
            ? "Keep it fresh"
            : `Earn up to 25 diamonds · ${count}/2 complete`}
        </small>
      </span>
      <span aria-hidden="true">↗</span>
    </Link>
  );
}
