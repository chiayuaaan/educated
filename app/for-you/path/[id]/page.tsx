import { notFound } from "next/navigation";
import { getLearningPath, learningPaths } from "@/content/learning-paths";
import { LearningPathRoom } from "@/components/LearningPaths";
export const generateStaticParams = () =>
  learningPaths.map((p) => ({ id: p.id }));
export const metadata = { title: "Your learning path | Educated?" };
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const path = getLearningPath((await params).id);
  if (!path) notFound();
  return <LearningPathRoom path={path} />;
}
