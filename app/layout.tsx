import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Educated? — Wander into knowledge",
  description:
    "An interactive illustrated journey through people, events, art and ideas.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
