import type { Metadata } from "next";
import { RoleplayIntroduction } from "@/components/RoleplayLibrary";
export const metadata: Metadata = {
  title: "Dunkirk, 1940 · Before you begin | Educated?",
};
export default function DunkirkIntroduction() {
  return <RoleplayIntroduction />;
}
