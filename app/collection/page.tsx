import { LearningCollection } from "@/components/LearningCollection";
export const metadata = { title: "Your collection | Educated?" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ focus?: string | string[] }>;
}) {
  const { focus } = await searchParams;
  return (
    <LearningCollection focus={typeof focus === "string" ? focus : undefined} />
  );
}
