import { notFound } from "next/navigation";
import { ProfileExperience } from "@/components/ProfileExperience";
import { getPerson } from "@/content/people";
import { ConversationExperience } from "@/components/ConversationExperience";
import { trumpConversation } from "@/content/conversations";
import { RewardGate } from "@/components/RewardGate";
import { StudyRoom } from "@/components/StudyRoom";

export default async function PersonPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (slug === "isaac-newton")
    return (
      <RewardGate id="newton-study">
        <StudyRoom kind="newton" />
      </RewardGate>
    );
  if (slug === trumpConversation.slug) {
    return <ConversationExperience person={trumpConversation} />;
  }
  const person = getPerson(slug);
  if (!person) notFound();
  return <ProfileExperience person={person} />;
}
