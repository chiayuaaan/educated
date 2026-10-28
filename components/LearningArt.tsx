import { getDiscussionParticipant } from "@/content/discussion";
import { DiscussionPortrait } from "./DiscussionPortrait";
export function RewardIcon({
  kind = "diamond",
  className = "",
}: {
  kind?: string;
  className?: string;
}) {
  const paths: Record<string, string> = {
    diamond:
      "M5 13 12 5h16l7 8-15 22L5 13Zm0 0h30M12 5l8 30L28 5M13 13l7-8 7 8",
    spark: "m20 3 4 11 12-4-8 10 9 6-13 1-4 12-4-12-13-1 9-6-8-10 12 4Z",
    star: "m20 4 5 10 11 2-8 8 2 12-10-6-10 6 2-12-8-8 11-2Z",
    flask: "M14 4h12m-10 0v12L6 31q-2 5 4 5h20q6 0 4-5L24 16V4M11 25h18",
    book: "M20 9Q9 3 4 8v25q8-5 16 0 8-5 16 0V8q-5-5-16 1Zm0 0v24M9 14h6m-6 6h6m10-6h6m-6 6h6",
    eye: "M3 20Q20-2 37 20 20 42 3 20Zm22 0a5 5 0 1 1-10 0 5 5 0 0 1 10 0",
    cards: "M8 12h25v23H8ZM4 28 1 7l24-4 2 7M14 20h13m-13 6h9",
    compass: "M36 20a16 16 0 1 1-32 0 16 16 0 0 1 32 0ZM25 13l-4 10-7 4 3-10Z",
    key: "M22 13a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-3 7 15 15m-7-7 5-5m-1 9 5-5",
  };
  return (
    <svg
      className={className}
      viewBox="0 0 40 40"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[kind] ?? paths.spark} />
    </svg>
  );
}
export function LearningImage({
  image,
  title,
  person,
}: {
  image: string;
  title: string;
  person?: string;
}) {
  const participant = person ? getDiscussionParticipant(person) : null;
  return participant ? (
    <span className="learn-portrait">
      <DiscussionPortrait person={participant} />
    </span>
  ) : (
    <img src={image} alt={title} loading="lazy" />
  );
}
