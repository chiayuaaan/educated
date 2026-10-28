"use client";
import Link from "next/link";
import { useLearning } from "./LearningProvider";
import { rewardUnlocked } from "@/lib/learning";
import { RewardIcon } from "./LearningArt";
export function BonusEventEntry() {
  const { state } = useLearning(),
    owned = rewardUnlocked(state, "principia-story");
  return (
    <Link
      className="learn-bonus-entry"
      href={
        owned ? "/events/newton-principia" : "/collection?focus=principia-story"
      }
    >
      <RewardIcon kind="key" />
      {owned
        ? "Publishing the Principia · Your bonus story ↗"
        : "Bonus story · Unlock in your collection ↗"}
    </Link>
  );
}
export function NewtonMatchEntry() {
  const { state } = useLearning(),
    owned = rewardUnlocked(state, "newton-study");
  return (
    <div className="match-meet-unlock">
      <span>
        {owned
          ? "Newton’s study is in your collection."
          : "You can unlock Newton’s study with learning diamonds."}
      </span>
      <Link
        href={owned ? "/people/isaac-newton" : "/collection?focus=newton-study"}
      >
        {owned ? "Meet Newton ↗" : "See discovery ↗"}
      </Link>
    </div>
  );
}
