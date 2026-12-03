"use client";

import Link from "next/link";
import Image from "next/image";
import { FormEvent, useEffect, useRef, useState } from "react";
import type { Person, RelatedObject } from "@/content/people";
import { WorldNav } from "./WorldNav";
import { TopicActivity } from "./RewardGate";
import { useNotesJournal } from "./NotesProvider";
import { MakeNotesLink } from "./MakeNotesLink";
import { AnswerEvidence } from "./AnswerEvidence";
import { readPrefilledQuestion } from "@/lib/learning-links";
import { VoiceInput, VoiceReply } from "./VoiceControls";

type Message = {
  role: "user" | "assistant";
  content: string;
  sourceIds?: string[];
  answerType?: string;
};

function ObjectIllustration({ object }: { object: RelatedObject }) {
  return (
    <span
      className={`profile-object-sprite profile-object-sprite--${object.id}`}
      role="img"
      aria-label={object.name}
    >
      {/* A single locally generated sprite keeps all three object illustrations stylistically identical. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/illustrations/profile-object-sprite.png"
        alt=""
        aria-hidden="true"
      />
    </span>
  );
}

export function ProfileExperience({ person }: { person: Person }) {
  const [selectedObject, setSelectedObject] = useState<RelatedObject | null>(
    person.objects[0],
  );
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Welcome to the laboratory. I am an educational simulation based on Marie Curie’s documented life and work. What would you like to investigate?",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [dictating, setDictating] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const question = readPrefilledQuestion();
    if (question) {
      setInput(question);
      setChatOpen(true);
    }
  }, [person.slug]);
  const archiveForNotes = useNotesJournal(
    {
      id: `person:${person.slug}`,
      title: person.name,
      category: "People",
      topicIds: [`person:${person.slug}`],
      messages: messages.slice(-40).map(({ role, content }) => ({
        role,
        content,
        speaker: role === "user" ? "You" : "Marie (AI recreation)",
      })),
    },
    messages.some((m) => m.role === "user") && !loading,
  );

  async function sendMessage(event: FormEvent) {
    event.preventDefault();
    const message = input.trim();
    if (!message || loading || dictating) return;
    const history = messages.slice(-8);
    setMessages((current) => [...current, { role: "user", content: message }]);
    setInput("");
    setLoading(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ personSlug: person.slug, message, history }),
      });
      const data = (await response.json()) as {
        reply?: string;
        error?: string;
        mode?: string;
        sourceIds?: string[];
        answerType?: string;
      };
      if (!response.ok || !data.reply)
        throw new Error(data.error || "No response was returned.");
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: data.reply!,
          sourceIds: data.sourceIds,
          answerType: data.answerType,
        },
      ]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content:
            error instanceof Error
              ? error.message
              : "The laboratory line is quiet. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
      window.setTimeout(() => inputRef.current?.focus(), 0);
    }
  }

  return (
    <main className="profile-page">
      <WorldNav inline current="people" />
      <div className="profile-header profile-header--context">
        <Link href="/people" className="back-link">
          ← Back to the people rooms
        </Link>
        <button
          className="profile-chat-shortcut"
          onClick={() => setChatOpen(true)}
        >
          Talk with Marie <span>↗</span>
        </button>
      </div>

      <section className="profile-hero" aria-labelledby="person-name">
        <div className="profile-wall-note profile-wall-note--one">
          Observe twice.
          <br />
          Conclude once.
        </div>
        <div className="profile-window" aria-hidden="true">
          <span />
          <span />
          <i />
          <i />
        </div>
        <div className="profile-person">
          <div className="profile-halo">{person.years}</div>
          <Image
            className="profile-person-image"
            src="/illustrations/marie-curie-lab.png"
            alt={person.name}
            width={1024}
            height={1536}
            priority
          />
        </div>
        <div className="profile-intro">
          <p className="eyebrow">{person.role}</p>
          <h1 id="person-name">
            Marie
            <br />
            <em>Curie</em>
          </h1>
          <p>{person.shortDescription}</p>
          <button onClick={() => setChatOpen(true)}>
            Ask a question <span>→</span>
          </button>
        </div>
        <div className="profile-scroll-note">
          <span>Objects tell stories too</span>↓
        </div>
      </section>

      <section
        className={`object-lab object-lab--focus-${selectedObject?.id ?? "flask"}`}
        aria-labelledby="objects-title"
      >
        <div className="lab-ambience" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <div className="object-lab__copy">
          <p className="eyebrow">Inside the laboratory</p>
          <h2 id="objects-title">Pick something up.</h2>
          <p>
            Each object opens a different route into Curie’s work. Click, tap or
            focus one to inspect it.
          </p>
        </div>
        <div className="object-shelf" role="list" aria-label="Related objects">
          {person.objects.map((object) => (
            <button
              key={object.id}
              role="listitem"
              className={`object-button object-button--${object.accent} ${selectedObject?.id === object.id ? "is-selected" : ""}`}
              onClick={() => setSelectedObject(object)}
              aria-pressed={selectedObject?.id === object.id}
            >
              <ObjectIllustration object={object} />
              <span className="object-name">{object.name}</span>
            </button>
          ))}
        </div>
        <aside
          className={`object-note object-note--${selectedObject?.accent ?? "blue"}`}
          aria-live="polite"
        >
          <p className="eyebrow">{selectedObject?.eyebrow}</p>
          <h3>{selectedObject?.name}</h3>
          <p>{selectedObject?.description}</p>
          <button
            onClick={() => {
              setChatOpen(true);
              setInput(
                `Tell me more about the ${selectedObject?.name.toLowerCase()}.`,
              );
            }}
          >
            Ask Marie about this ↗
          </button>
        </aside>
      </section>

      <section className="profile-story" aria-labelledby="story-title">
        <div>
          <TopicActivity topicId="curie" />
          <p className="eyebrow">A life of measurement</p>
          <h2 id="story-title">The story behind the glow.</h2>
          <p>{person.biography}</p>
          <blockquote>
            “{person.quote}”<cite>— attributed to Marie Curie</cite>
          </blockquote>
        </div>
        <ol>
          {person.contributions.map((contribution, index) => (
            <li key={contribution}>
              <span>0{index + 1}</span>
              {contribution}
            </li>
          ))}
        </ol>
      </section>

      <section className="profile-sources">
        <p className="eyebrow">Check the record</p>
        <h2>Sources, not secrets.</h2>
        <div>
          {person.sources.map((source) => (
            <a
              key={source.href}
              href={source.href}
              target="_blank"
              rel="noreferrer"
            >
              {source.label}
              <span>↗</span>
            </a>
          ))}
        </div>
        <p>
          Generated conversation is an educational reconstruction. It may
          simplify complex history, so important claims should be checked
          against these sources.
        </p>
      </section>

      {chatOpen && (
        <div
          className="chat-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.currentTarget === event.target) setChatOpen(false);
          }}
        >
          <section
            className="chat-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="chat-title"
          >
            <header>
              <div>
                <span className="chat-status" />{" "}
                <p>
                  <small>Educational simulation</small>
                  <strong id="chat-title">A conversation with Marie</strong>
                </p>
              </div>
              <button
                onClick={() => setChatOpen(false)}
                aria-label="Close conversation"
              >
                ×
              </button>
            </header>
            <div className="chat-disclaimer">
              Not the real Marie Curie. Answers should be checked against the
              cited sources.
            </div>
            <MakeNotesLink
              threadId={`person:${person.slug}`}
              onPrepare={archiveForNotes}
            />
            <div className="chat-messages" aria-live="polite">
              {messages.map((message, index) => (
                <div
                  key={`${message.role}-${index}`}
                  className={`chat-message chat-message--${message.role}`}
                >
                  {message.content}
                  {message.role === "assistant" && (
                    <AnswerEvidence
                      kind={message.answerType}
                      sources={person.sources
                        .map((s, i) => ({ ...s, id: `curie-${i + 1}` }))
                        .filter((s) => message.sourceIds?.includes(s.id))}
                      reconstructed
                    />
                  )}
                  {message.role === "assistant" && (
                    <VoiceReply
                      text={message.content}
                      speaker={person.name}
                      contextKey={`${person.slug}:${index}`}
                      disabled={loading}
                    />
                  )}
                </div>
              ))}
              {loading && (
                <div
                  className="chat-typing"
                  aria-label="Marie simulation is responding"
                >
                  <i />
                  <i />
                  <i />
                </div>
              )}
            </div>
            <div className="chat-prompts">
              {[
                "Why did pitchblende interest you?",
                "How did you keep going?",
                "Tell me about the X-ray cars.",
              ].map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => {
                    setInput(prompt);
                    inputRef.current?.focus();
                  }}
                >
                  {prompt}
                </button>
              ))}
            </div>
            <form onSubmit={sendMessage}>
              <input
                ref={inputRef}
                value={input}
                maxLength={600}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Ask about her life or work…"
                aria-label="Your question"
              />
              <button
                type="submit"
                disabled={!input.trim() || loading || dictating}
                aria-label="Send question"
              >
                ↑
              </button>
            </form>
            <VoiceInput
              value={input}
              onChange={setInput}
              contextKey={person.slug}
              disabled={loading}
              onActiveChange={setDictating}
            />
          </section>
        </div>
      )}
    </main>
  );
}
