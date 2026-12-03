import type { Metadata } from "next";
import { RoleplayLibrary } from "@/components/RoleplayLibrary";
export const metadata: Metadata = {
  title: "Historical role-play | Educated?",
  description:
    "Step into a life in the past. An immersive, choice-driven historical experience with a journal, relationships and different possible outcomes.",
};
export default function RoleplayPage() {
  return <RoleplayLibrary />;
}
