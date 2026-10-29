import type { Metadata } from "next";
import "./globals.css";
import "./learning.css";
import { LearningProvider } from "@/components/LearningProvider";
import { NotesProvider } from "@/components/NotesProvider";
import { RecommendationsProvider } from "@/components/RecommendationsProvider";
import "./notes.css";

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
            <NotesProvider>{children}</NotesProvider>
          </RecommendationsProvider>
        </LearningProvider>
      </body>
    </html>
  );
}
