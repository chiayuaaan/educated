import { notFound } from "next/navigation";
import { historicalMoments } from "@/content/discovery";
import { HistoryStory } from "@/components/HistoryStory";
import { parseDiscovery } from "@/lib/discovery";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return {
    title: `${historicalMoments.find((moment) => moment.slug === slug)?.title ?? "History"} — Educated?`,
  };
}
export default async function StoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    continent?: string;
    country?: string;
    start?: string;
    end?: string;
  }>;
}) {
  const { slug } = await params;
  const moment = historicalMoments.find(
    (item) => item.slug === slug && item.fullStory,
  );
  if (!moment) notFound();
  return (
    <HistoryStory
      moment={moment}
      selection={parseDiscovery(await searchParams)}
    />
  );
}
