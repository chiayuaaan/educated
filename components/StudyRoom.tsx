"use client";
import Link from "next/link";
import { useState } from "react";
import { getLearningTopic } from "@/content/learning";
import { WorldNav } from "./WorldNav";
import { TopicActivity } from "./RewardGate";
export function StudyRoom({ kind }: { kind: "newton" | "principia" }) {
  const [chapter, setChapter] = useState(0);
  const topic = getLearningTopic(kind)!;
  const chapters =
    kind === "newton"
      ? [
          {
            tab: "Motion",
            title: "Earth and sky, connected.",
            text: "Newton’s Principia brought motion and universal gravitation into a mathematical framework. A falling object and the motion of celestial bodies could be studied with connected principles.",
          },
          {
            tab: "Evidence",
            title: "A story is not a demonstration.",
            text: "Our apple scene is an illustration, not proof that an apple struck Newton’s head. The important connection is the question: could the same ideas explain motion on Earth and in the heavens? Scientific explanation requires more than a memorable anecdote.",
          },
          {
            tab: "The book",
            title: "An idea reaches the world.",
            text: "Published in 1687, the Principia reached print with Edmond Halley’s encouragement and financial support. A book that changed science also depended on people willing to support its publication.",
          },
        ]
      : [
          {
            tab: "1686",
            title: "An unexpected obstacle.",
            text: "The Royal Society had spent heavily on an illustrated history of fishes, Historia Piscium. Its depleted funds meant that the Society could not fulfil its promise to support publication of Newton’s Principia.",
          },
          {
            tab: "Halley",
            title: "Someone backs the idea.",
            text: "Edmond Halley recognised the promise of Newton’s work. He helped secure funds and provided much of the money himself. Scientific ideas needed practical support to reach readers.",
          },
          {
            tab: "1687",
            title: "The Principia appears.",
            text: "The book was published in 1687. Its account of motion and gravitation became a landmark in science. The story also reminds us to notice publishers, supporters and material costs—not only the name on the cover.",
          },
        ];
  return (
    <main className="learn-shell study-room">
      <WorldNav inline current={kind === "newton" ? "people" : "events"} />
      <div className="study-room__main">
        <Link
          className="learn-text-link"
          href={kind === "newton" ? "/people" : "/events"}
        >
          ← {kind === "newton" ? "People" : "Events"}
        </Link>
        <header className="study-room__heading">
          <div>
            <p className="learn-eyebrow">
              {kind === "newton"
                ? "AN UNLOCKED ENCOUNTER / 1642–1727"
                : "AN UNLOCKED EVENT / LONDON, 1687"}
            </p>
            <h1>
              {kind === "newton"
                ? "Isaac Newton."
                : "Publishing the Principia."}
            </h1>
            <p>{topic.subtitle}</p>
          </div>
          <Link className="learn-text-link" href="/field-notes">
            Keep a field note ↗
          </Link>
        </header>
        <section className="study-room__stage">
          <div className="study-room__illustration">
            <img
              src="/illustrations/newton-flat-v2.png"
              alt="An editorial illustration of Newton beneath an apple tree"
            />
            <span>
              EDITORIAL ILLUSTRATION · NOT A RECORD OF AN EXACT INCIDENT
            </span>
          </div>
          <div>
            <div className="study-room__tabs" aria-label="Explore the study">
              {chapters.map((c, i) => (
                <button
                  key={c.tab}
                  aria-pressed={chapter === i}
                  onClick={() => setChapter(i)}
                >
                  {c.tab}
                </button>
              ))}
            </div>
            <article className="study-room__chapter" aria-live="polite">
              <h2>{chapters[chapter].title}</h2>
              <p>{chapters[chapter].text}</p>
            </article>
            <TopicActivity topicId={kind} />
          </div>
        </section>
        <footer className="study-room__related">
          <a href={topic.source.href} target="_blank" rel="noreferrer">
            Royal Society · Read the record ↗
          </a>
          {kind === "newton" ? (
            <Link href="/people?group=1">
              Invite Newton to a group discussion ↗
            </Link>
          ) : (
            <Link href="/people/isaac-newton">Visit Newton’s study ↗</Link>
          )}
          {kind === "newton" && (
            <Link href="/events/newton-principia">
              Discover the publication story ↗
            </Link>
          )}
        </footer>
      </div>
    </main>
  );
}
