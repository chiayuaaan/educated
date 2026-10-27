import type { Metadata } from "next";
import { ArtworkGallery } from "@/components/ArtworkGallery";
export const metadata: Metadata = { title: "The open collection — Educated?" };
export default async function ArtworkPage({
  searchParams,
}: {
  searchParams: Promise<{ work?: string }>;
}) {
  const { work } = await searchParams;
  return <ArtworkGallery initialSlug={work} />;
}
