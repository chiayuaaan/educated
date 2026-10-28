import { notFound } from "next/navigation";
import { LearningActivity } from "@/components/LearningActivity";
import { getLearningTopic, learningTopics } from "@/content/learning";
export function generateStaticParams() {
  return learningTopics.map((t) => ({ slug: t.id }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const topic = getLearningTopic((await params).slug);
  return {
    title: topic
      ? `${topic.title} · Quiz & flashcards | Educated?`
      : "Activity not found",
  };
}
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const topic = getLearningTopic((await params).slug);
  if (!topic) notFound();
  return <LearningActivity key={topic.id} topic={topic} />;
}
