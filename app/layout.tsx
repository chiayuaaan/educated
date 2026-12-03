import type { Metadata } from "next";
import "./globals.css";
import "./learning.css";
import { LearningProvider } from "@/components/LearningProvider";
import { NotesProvider } from "@/components/NotesProvider";
import { RecommendationsProvider } from "@/components/RecommendationsProvider";
import "./notes.css";
import "./learning-upgrades.css";
import "./alignment.css";
import "./voice.css";
import "./editorial.css";
import "./typography.css";
import { PracticeProvider } from "@/components/PracticeProvider";

export const metadata: Metadata = {
  title: "Educated? — Wander into knowledge",
  description:
    "An interactive illustrated journey through people, events, art and ideas.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <LearningProvider>
          <RecommendationsProvider>
            <NotesProvider>
              <PracticeProvider>{children}</PracticeProvider>
            </NotesProvider>
          </RecommendationsProvider>
        </LearningProvider>
      </body>
    </html>
  );
}
