import type { Metadata } from "next";
import { DiscussionRoom } from "@/components/DiscussionRoom";
import { roomIdPattern } from "@/lib/discussion";
import "./discussion.css";
export const metadata: Metadata = {
  title: "A seat at the table — Educated?",
  description:
    "An imagined, moderated discussion between notable minds. Choose your guests, take your seat and explore another perspective.",
};
export default async function GroupDiscussionPage({
  searchParams,
}: {
  searchParams: Promise<{ room?: string }>;
}) {
  const { room } = await searchParams;
  const id = typeof room === "string" && roomIdPattern.test(room) ? room : null;
  return <DiscussionRoom key={id ?? "new"} roomId={id} />;
}
