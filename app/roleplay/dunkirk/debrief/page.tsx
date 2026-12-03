import type { Metadata } from "next";
import { RoleplayDebrief } from "@/components/RoleplayDebrief";
export const metadata: Metadata = {
  title: "Your journey · Historical role-play | Educated?",
};
export default function DunkirkDebrief() {
  return <RoleplayDebrief />;
}
