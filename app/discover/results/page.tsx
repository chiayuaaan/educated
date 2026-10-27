import type { Metadata } from "next";
import { DiscoveryTimeline } from "@/components/DiscoveryTimeline";
import { parseDiscovery } from "@/lib/discovery";
export const metadata: Metadata = {
  title: "Your journey through time — Educated?",
};
export default async function ResultsPage({
  searchParams,
}: {
  searchParams: Promise<{
    continent?: string;
    country?: string;
    start?: string;
    end?: string;
  }>;
}) {
  return <DiscoveryTimeline selection={parseDiscovery(await searchParams)} />;
}
