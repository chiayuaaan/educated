import type { Metadata } from "next";
import { PersonalityQuiz } from "@/components/PersonalityQuiz";
export const metadata: Metadata = {
  title: "Find your notable-person match | Educated?",
  description:
    "Sixteen questions, four personality angles and a new connection to history. A playful learning-style quiz.",
};
export default function PersonalityPage() {
  return <PersonalityQuiz />;
}
