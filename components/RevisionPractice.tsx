"use client";
import Link from "next/link";
import { useState } from "react";
import type { NoteDeck } from "@/lib/notes";
import {
  makeNotesReview,
  makePersonalNoteReview,
  type ReviewDeck,
} from "@/lib/practice";
import { usePractice } from "./PracticeProvider";
import { WorldNav } from "./WorldNav";

export function NotesRevision({ deck }: { deck: NoteDeck }) {
  const practice = usePractice(),
    [selected, setSelected] = useState<number[]>([]),
    [saved, setSaved] = useState("");
  return (
    <details className="revision-maker">
      <summary>Make revision cards & questions</summary>
      <p>
        Choose the slides to practise. Prompts use your note text; this is not a
        new factual verification.
      </p>
      <fieldset>
        <legend>Select slides</legend>
        {deck.slides.map((s, i) => (
          <label key={i}>
            <input
              type="checkbox"
              checked={selected.includes(i)}
              onChange={(e) => {
                setSelected(
                  e.target.checked
                    ? [...selected, i]
                    : selected.filter((v) => v !== i),
                );
                setSaved("");
              }}
            />
            {s.title}
          </label>
        ))}
      </fieldset>
      <button
        className="lp-button"
        disabled={!selected.length || !practice.ready}
        onClick={() => {
          const next = makeNotesReview(deck, selected);
          if (next && practice.save(next)) setSaved(next.id);
        }}
      >
        Create my revision deck
      </button>
      {saved && (
        <p role="status">
          Cards and self-check questions are ready.{" "}
          <Link href={`/learn/review?deck=${encodeURIComponent(saved)}`}>
            Practise this deck
          </Link>
        </p>
      )}
    </details>
  );
}
export function PersonalNoteRevision({
  topicId,
  text,
}: {
  topicId: string;
  text: string;
}) {
  const practice = usePractice(),
    [saved, setSaved] = useState(false);
  return (
    <div className="revision-note-action">
      <button
        disabled={!text.trim() || !practice.ready}
        onClick={() => {
          const deck = makePersonalNoteReview(topicId, text);
          if (deck) setSaved(practice.save(deck));
        }}
      >
        Make a card from my note
      </button>
      {saved && (
        <Link href={`/learn/review?deck=note-${topicId}`}>
          Practise my note
        </Link>
      )}
    </div>
  );
}
export function RevisionPractice({ initialId }: { initialId?: string }) {
  const practice = usePractice();
  const [selected, setSelected] = useState(initialId ?? ""),
    [mode, setMode] = useState<"cards" | "questions" | null>(null),
    [queue, setQueue] = useState<string[]>([]),
    [revealed, setRevealed] = useState(false),
    [draft, setDraft] = useState(""),
    [count, setCount] = useState(0);
  const deck = practice.state.decks.find((d) => d.id === selected),
    card = deck?.cards.find((c) => c.id === queue[0]);
  function start(d: ReviewDeck, type: "cards" | "questions") {
    setSelected(d.id);
    setMode(type);
    setQueue(d.cards.map((c) => c.id));
    setRevealed(false);
    setDraft("");
    setCount(0);
  }
  function next(known: boolean) {
    if (!deck || !card) return;
    practice.remember(deck.id, card.id, known);
    setQueue(known ? queue.slice(1) : [...queue.slice(1), card.id]);
    if (known) setCount((n) => n + 1);
    setRevealed(false);
    setDraft("");
  }
  return (
    <main className="lp-page lp-page--revision">
      <WorldNav inline current="learn" />
      <div className="lp-container">
        <Link className="lp-back" href="/learn">
          Back to the learning playground
        </Link>
        <header className="lp-path-hero">
          <p className="lp-eyebrow">YOUR REVISION SHELF</p>
          <h1>Give an idea another look.</h1>
          <p>
            Missed quiz questions and the notes you choose to practise. No
            timer, no points to lose.
          </p>
        </header>
        {!practice.storageAvailable && (
          <p role="status">
            Storage is unavailable; practice may not be saved after leaving.
          </p>
        )}
        {!practice.ready ? (
          <p role="status">Opening your shelf…</p>
        ) : !practice.state.decks.length ? (
          <section className="revision-empty">
            <h2>A little space for what’s next.</h2>
            <p>
              Finish a quiz to collect questions you missed, or select slides in
              Notes studio to make a personal revision deck.
            </p>
            <div className="lp-actions">
              <Link className="lp-button" href="/learn">
                Try a quiz
              </Link>
              <Link href="/field-notes">Open Notes studio</Link>
            </div>
          </section>
        ) : (
          <div className="revision-layout">
            <aside aria-label="Revision decks">
              <p className="lp-eyebrow">Your collection</p>
              {practice.state.decks.map((d) => (
                <button
                  key={d.id}
                  aria-pressed={d.id === selected}
                  onClick={() => {
                    setSelected(d.id);
                    setMode(null);
                  }}
                >
                  <small>
                    {d.origin === "quiz" ? "Quiz revision" : "Selected notes"}
                  </small>
                  <strong>{d.title}</strong>
                  <span>
                    {d.cards.length} {d.cards.length === 1 ? "card" : "cards"} ·{" "}
                    {d.remembered.length} remembered
                  </span>
                </button>
              ))}
            </aside>
            <section className="revision-stage" aria-label="Revision activity">
              {!deck ? (
                <p>Choose a deck to begin.</p>
              ) : !mode ? (
                <>
                  <p className="lp-eyebrow">
                    {deck.origin === "quiz"
                      ? "PREPARED ANSWERS & EXPLANATIONS"
                      : "YOUR NOTE TEXT · NOT INDEPENDENTLY FACT-CHECKED"}
                  </p>
                  <h2>{deck.title}</h2>
                  <p>
                    Choose how you want to practise. Questions use
                    self-assessment, not AI marking. Practice does not award
                    additional diamonds.
                  </p>
                  <div className="lp-actions">
                    <button
                      className="lp-button"
                      onClick={() => start(deck, "cards")}
                    >
                      Flip flashcards
                    </button>
                    <button onClick={() => start(deck, "questions")}>
                      Answer practice questions
                    </button>
                  </div>
                </>
              ) : !card ? (
                <>
                  <p className="lp-eyebrow">A little more remembered</p>
                  <h2>That’s another connection kept.</h2>
                  <p role="status">
                    {deck.cards.length} of {deck.cards.length} recalled in this
                    session.
                  </p>
                  <button
                    className="lp-button"
                    onClick={() => start(deck, mode)}
                  >
                    Practise again
                  </button>
                </>
              ) : (
                <>
                  <p className="lp-eyebrow">
                    {mode === "cards"
                      ? "RECALL, THEN REVEAL"
                      : "PUT IT IN YOUR OWN WORDS"}
                  </p>
                  <progress
                    aria-label="Revision progress"
                    max={deck.cards.length}
                    value={count}
                  />
                  <h2>{card.front}</h2>
                  {mode === "questions" && (
                    <label className="revision-answer">
                      Your answer
                      <textarea
                        rows={4}
                        maxLength={2000}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder="Try answering before you reveal the notes…"
                      />
                    </label>
                  )}
                  {!revealed ? (
                    <button
                      className="lp-button"
                      onClick={() => setRevealed(true)}
                    >
                      Reveal {mode === "cards" ? "answer" : "suggested answer"}
                    </button>
                  ) : (
                    <div className="revision-reveal">
                      <h3>
                        {deck.origin === "quiz"
                          ? "Prepared explanation"
                          : "From your notes"}
                      </h3>
                      <p>{card.back}</p>
                      {card.sources.map((s) => (
                        <a
                          key={s.href}
                          href={s.href}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {s.label}
                        </a>
                      ))}
                      <p>
                        Compare the key ideas yourself. This is not an
                        automatically graded test.
                      </p>
                      <div className="lp-actions">
                        <button onClick={() => next(false)}>
                          Review again
                        </button>
                        <button
                          className="lp-button"
                          onClick={() => next(true)}
                        >
                          I recalled the key ideas
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
        )}
        <p className="lp-footnote">
          Saved in this browser only. Your typed practice answer is not sent to
          an AI service or stored.
        </p>
      </div>
    </main>
  );
}
