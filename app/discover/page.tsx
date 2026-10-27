import type { Metadata } from "next";
import { DiscoveryExperience } from "@/components/DiscoveryExperience";
import { parseDiscovery } from "@/lib/discovery";
export const metadata: Metadata = {
  title: "A place. A time. — Educated?",
  description:
    "Turn the globe, choose a place and time, and follow the connections between people, inventions, events and art.",
};
export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<{
    continent?: string;
    country?: string;
    start?: string;
    end?: string;
  }>;
}) {
  return <DiscoveryExperience initial={parseDiscovery(await searchParams)} />;
}
