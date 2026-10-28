import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { artworks, getArtwork } from "@/content/artworks";
import { ArtworkDetail } from "@/components/ArtworkDetail";
import { RewardGate } from "@/components/RewardGate";
import { rewardForHref } from "@/content/learning";

export function generateStaticParams() {
  return artworks.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const work = getArtwork(slug);
  return {
    title: work ? `${work.title} — Educated?` : "Artwork not found",
    description: work?.summary,
  };
}
export default async function ArtworkPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const work = getArtwork(slug);
  if (!work) notFound();
  const reward = rewardForHref(`/artwork/${slug}`);
  return reward ? (
    <RewardGate id={reward.id}>
      <ArtworkDetail work={work} />
    </RewardGate>
  ) : (
    <ArtworkDetail work={work} />
  );
}
