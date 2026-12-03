import { HeritageCollection } from "@/components/HeritageCollection";

export const metadata = {
  title: "AR heritage explorer — Educated?",
  description:
    "Explore museum sculpture scans and NASA’s lunar module in 3D and real-world AR. Investigate the details and save your discoveries.",
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  return (
    <HeritageCollection
      initialCategory={
        category === "sculpture" || category === "space" ? category : "all"
      }
    />
  );
}
