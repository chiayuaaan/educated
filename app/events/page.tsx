import type { Metadata } from "next";
import { EventGallery } from "@/components/EventGallery";
export const metadata: Metadata = {
  title: "Events — Step into a moment | Educated?",
  description:
    "Explore history from the inside. Enter an illustrated event, meet a guide and discover the details.",
};
export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{ event?: string }>;
}) {
  const params = await searchParams;
  return <EventGallery initialSlug={params.event} />;
}
