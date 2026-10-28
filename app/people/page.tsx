import { PeopleWorld } from "@/components/PeopleWorld";

export default async function PeoplePage({
  searchParams,
}: {
  searchParams: Promise<{ group?: string }>;
}) {
  return <PeopleWorld openGroup={(await searchParams).group === "1"} />;
}
