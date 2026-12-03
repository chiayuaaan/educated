import type { Metadata } from "next";
import { RoleplayExperience } from "@/components/RoleplayExperience";
export const metadata: Metadata = {
  title: "The road to Dunkirk · Historical role-play | Educated?",
};
export default function DunkirkPlay() {
  return <RoleplayExperience />;
}
