import Link from "next/link";
import { WorldNav } from "./WorldNav";
import { DiscussionPortrait } from "./DiscussionPortrait";
import {
  getDiscussionParticipant,
  type ParticipantId,
} from "@/content/discussion";

export function PersonalityPortrait({
  id,
  decorative = false,
  className = "",
}: {
  id: ParticipantId;
  decorative?: boolean;
  className?: string;
}) {
  const person = getDiscussionParticipant(id)!;
  return (
    <span className={`match-portrait ${className}`}>
      <DiscussionPortrait person={person} decorative={decorative} />
    </span>
  );
}
export function MatchMark({
  kind = "spark",
}: {
  kind?: "spark" | "orbit" | "steps" | "voice";
}) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      aria-hidden="true"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {kind === "spark" ? (
        <>
          <path d="m39 8 5 23 21-10-16 20 22 8-25 1 1 23-12-20-19 15 11-23L7 35l24-1z" />
          <path d="m65 5 3 7m4-5-8 3M11 66l-3 7m-2-6 8 5" />
        </>
      ) : kind === "orbit" ? (
        <>
          <ellipse
            cx="40"
            cy="40"
            rx="32"
            ry="13"
            transform="rotate(-34 40 40)"
          />
          <ellipse
            cx="40"
            cy="40"
            rx="13"
            ry="32"
            transform="rotate(-34 40 40)"
          />
          <circle cx="40" cy="40" r="6" />
          <circle cx="61" cy="17" r="4" fill="currentColor" />
        </>
      ) : kind === "steps" ? (
        <>
          <path d="M9 62h19V43h21V24h22M17 15l8 8 15-13M30 65l8 7 23-23" />
          <path d="M57 49h10v10" />
        </>
      ) : (
        <>
          <path d="M12 18h51v35H35L22 67V53H12z" />
          <path d="M23 29h28M23 40h18M60 62h9V31" />
        </>
      )}
    </svg>
  );
}
export function PersonalityHeader({ result = false }: { result?: boolean }) {
  return <WorldNav inline current="personality" />;
}
