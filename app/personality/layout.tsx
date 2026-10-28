import type { ReactNode } from "react";
import { PersonalityProvider } from "@/components/PersonalityProvider";
import "./personality.css";
export default function PersonalityLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <PersonalityProvider>{children}</PersonalityProvider>;
}
