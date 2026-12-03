"use client";
import Link from "next/link";
import { useState } from "react";
import { learningTopics } from "@/content/learning";
import { useLearning } from "./LearningProvider";
import { WorldNav } from "./WorldNav";
import { LearningTabs } from "./LearningHub";
import { RewardIcon } from "./LearningArt";
import { PersonalNoteRevision } from "./RevisionPractice";
export function FieldNotes() {
  const { state, ready, saveNote, storageAvailable } = useLearning();
  const [editing, setEditing] = useState<string | null>(null),
    [draft, setDraft] = useState(""),
    [saved, setSaved] = useState("");
  const explored = learningTopics.filter((t) => state.explored.includes(t.id));
  return (
    <main className="learn-shell">
      <WorldNav inline current="notes" />
      <div className="learn-container">
        <LearningTabs active="notes" />
        <Link className="ns-notebook-banner" href="/field-notes">
          ▤ Notes studio{" "}
          <span>Turn conversations into visual revision notes ↗</span>
        </Link>
        <div className="learn-notes-heading">
          <RewardIcon kind="book" />
          <p className="learn-eyebrow">A NOTE TO YOUR FUTURE SELF</p>
          <h1>Keep the good bits.</h1>
          <p>
            A thought, a question, something you noticed. Your explored trails
            and learning wins live here.
          </p>
        </div>
        {!storageAvailable && (
          <p role="status" className="learn-alert">
            Notes cannot be saved on this device right now. Keep a separate copy
            of anything important.
          </p>
        )}
        <p role="status">{saved}</p>
        {!ready ? (
          <p>Opening your notebook…</p>
        ) : !explored.length ? (
          <section className="learn-notes-empty">
            <h2>A fresh page.</h2>
            <p>
              Visit one of the starter topics, then return to leave a note or
              reinforce what you learned.
            </p>
            <Link className="learn-button" href="/learn">
              Find a trail ↗
            </Link>
          </section>
        ) : (
          <div className="learn-notes-grid">
            {explored.map((topic) => {
              const entries = state.completions.filter((c) =>
                c.id.startsWith(`${topic.id}:`),
              );
              return (
                <article
                  key={topic.id}
                  className={`learn-note learn-tone--${topic.color}`}
                >
                  <div>
                    <p className="learn-eyebrow">{topic.category} / EXPLORED</p>
                    <RewardIcon kind="book" />
                  </div>
                  <h2>{topic.title}</h2>
                  <p className="learn-note__milestone">
                    {entries.length === 2
                      ? "Quiz + flashcards complete ✓"
                      : `${entries.length}/2 activities complete`}
                  </p>
                  {editing === topic.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        saveNote(topic.id, draft);
                        setEditing(null);
                        setSaved(`Note saved for ${topic.title}.`);
                      }}
                    >
                      <label htmlFor={`note-${topic.id}`}>Your note</label>
                      <textarea
                        id={`note-${topic.id}`}
                        maxLength={1600}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        rows={5}
                      />
                      <small>
                        {draft.length}/1600 · Saved on this device only
                      </small>
                      <div>
                        <button className="learn-button" type="submit">
                          Save note ✓
                        </button>
                        <button
                          className="learn-text-link"
                          type="button"
                          onClick={() => setEditing(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <p className="learn-note__text">
                        {state.notes[topic.id] ||
                          "What is one thing you want to remember?"}
                      </p>
                      <button
                        className="learn-text-link"
                        onClick={() => {
                          setEditing(topic.id);
                          setDraft(state.notes[topic.id] ?? "");
                          setSaved("");
                        }}
                      >
                        {state.notes[topic.id]
                          ? "Edit my note"
                          : "Write a note"}{" "}
                        ↗
                      </button>
                    </>
                  )}
                  <footer>
                    {state.notes[topic.id] && (
                      <PersonalNoteRevision
                        topicId={topic.id}
                        text={state.notes[topic.id]}
                      />
                    )}
                    <Link
                      href={`/field-notes?topic=${encodeURIComponent(topic.category === "People" ? `person:${topic.id === "curie" ? "marie-curie" : "isaac-newton"}` : topic.category === "Artwork" ? `artwork:${topic.id === "wave" ? "the-great-wave" : "wheat-field-with-cypresses"}` : topic.id === "principia" ? "study:principia" : "event:life-in-the-blitz")}`}
                    >
                      Make visual notes ↗
                    </Link>
                    <Link href={topic.href}>Revisit ↗</Link>
                    <Link href={`/learn/${topic.id}`}>Quiz & cards ↗</Link>
                  </footer>
                </article>
              );
            })}
          </div>
        )}
        <p className="learn-privacy">
          Notes and learning progress stay in this browser. Do not store private
          or sensitive information here. Clearing browser data removes this
          notebook.
        </p>
      </div>
    </main>
  );
}
