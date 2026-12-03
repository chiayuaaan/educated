import { RevisionPractice } from "@/components/RevisionPractice";
export const metadata = { title: "Your revision shelf | Educated?" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ deck?: string }>;
}) {
  const { deck } = await searchParams;
  return (
    <RevisionPractice
      initialId={
        typeof deck === "string" && /^[a-zA-Z0-9:_-]{1,120}$/.test(deck)
          ? deck
          : undefined
      }
    />
  );
}
