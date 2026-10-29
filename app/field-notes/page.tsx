import { NotesStudio } from "@/components/NotesStudio";
export const metadata = { title: "Notes studio | Educated?" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ thread?: string; topic?: string }>;
}) {
  const params = await searchParams;
  return (
    <NotesStudio
      initialThread={
        typeof params.thread === "string" ? params.thread : undefined
      }
      initialTopic={typeof params.topic === "string" ? params.topic : undefined}
    />
  );
}
