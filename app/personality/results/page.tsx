import type { Metadata } from "next";
import { PersonalityResults } from "@/components/PersonalityResults";
import { sharedPersonalityResult } from "@/lib/personality";
export const metadata: Metadata = {
  title: "Your notable-person match | Educated?",
  robots: { index: false, follow: false },
  description:
    "Your learning-style match, four trait balances and a little history to explore next.",
};
export default async function PersonalityResultPage({
  searchParams,
}: {
  searchParams: Promise<{ p?: string | string[]; v?: string | string[] }>;
}) {
  const shared = sharedPersonalityResult(await searchParams);
  return (
    <PersonalityResults
      sharedBins={shared.status === "shared" ? shared.bins : null}
      invalidShared={shared.status === "invalid"}
    />
  );
}
