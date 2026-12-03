import { notFound } from "next/navigation";
import { HeritageExplorer } from "@/components/HeritageExplorer";
import { getHeritageExhibit, heritageExhibits } from "@/content/heritage";

export const dynamicParams = false;
export function generateStaticParams() {
  return heritageExhibits.map((exhibit) => ({ slug: exhibit.id }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const exhibit = getHeritageExhibit(slug);
  return {
    title: `${exhibit?.title ?? "Exhibit"} in AR — Educated?`,
    description: exhibit?.summary,
  };
}
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const exhibit = getHeritageExhibit(slug);
  if (!exhibit) notFound();
  return <HeritageExplorer exhibit={exhibit} />;
}
