import { notFound } from "next/navigation";
import { getHistoryEvent, historyEvents } from "@/content/events";
import { EventRoom } from "@/components/EventRoom";
import { RewardGate } from "@/components/RewardGate";
import { StudyRoom } from "@/components/StudyRoom";
export function generateStaticParams() {
  return [
    ...historyEvents.map((event) => ({ slug: event.slug })),
    { slug: "newton-principia" },
  ];
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const slug = (await params).slug;
  if (slug === "newton-principia")
    return { title: "Publishing the Principia | Educated?" };
  const event = getHistoryEvent(slug);
  return {
    title: event
      ? `${event.title} ${event.place} | Educated?`
      : "Event not found",
  };
}
export default async function EventPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const slug = (await params).slug;
  if (slug === "newton-principia")
    return (
      <RewardGate id="principia-story">
        <StudyRoom kind="principia" />
      </RewardGate>
    );
  const event = getHistoryEvent(slug);
  if (!event) notFound();
  return <EventRoom key={event.slug} event={event} />;
}
