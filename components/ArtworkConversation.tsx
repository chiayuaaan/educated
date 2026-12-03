"use client";

import { useEffect, useRef, useState } from "react";
import type { Artwork } from "@/content/artworks";
import { useNotes, useNotesJournal } from "./NotesProvider";
import { MakeNotesLink } from "./MakeNotesLink";
import { AnswerEvidence } from "./AnswerEvidence";
import { readPrefilledQuestion } from "@/lib/learning-links";
import { VoiceInput, VoiceReply } from "./VoiceControls";

type Message = {
  role: "user" | "assistant";
  content: string;
  cited?: boolean;
  answerType?: string;
};
const questions = [
  { label: "History", question: "What’s the story?" },
  { label: "Meaning", question: "What could it mean?" },
  { label: "Details", question: "What should I look for?" },
];

function readHistory(key: string): Message[] {
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(key) || "[]");
    if (!Array.isArray(stored)) return [];
    return stored
      .filter(
        (item): item is Message =>
          typeof item === "object" &&
          item !== null &&
          (item.role === "user" || item.role === "assistant") &&
          typeof item.content === "string" &&
          item.content.length > 0 &&
          item.content.length <= 1_200 &&
          (item.cited === undefined || typeof item.cited === "boolean"),
      )
      .slice(-60);
  } catch {
    return [];
  }
}

export function ArtworkConversation({ work }: { work: Artwork }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"demo" | "live" | null>(null);
  const [ready, setReady] = useState(false);
  const [following, setFollowing] = useState(true);
  const [dictating, setDictating] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const log = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const pending = pendingQuestion !== null;
  const storageKey = `educated:artwork-chat:${work.slug}:v1`;
  const notes = useNotes();
  const archiveForNotes = useNotesJournal(
    {
      id: `artwork:${work.slug}`,
      title: work.title,
      category: "Artwork",
      topicIds: [`artwork:${work.slug}`],
      messages: messages.slice(-40).map(({ role, content }) => ({
        role,
        content,
        speaker: role === "user" ? "You" : "Gallery guide",
      })),
    },
    ready,
  );

  useEffect(() => {
    setInput(readPrefilledQuestion());
    setMessages(readHistory(storageKey));
    setReady(true);
    const abort = new AbortController();
    fetch("/api/chat", { signal: abort.signal })
      .then((response) => response.json())
      .then((data) => {
        if (data.mode === "demo" || data.mode === "live") setMode(data.mode);
      })
      .catch(() => {});
    return () => {
      abort.abort();
      controller.current?.abort();
    };
  }, [storageKey]);
  useEffect(() => {
    if (ready) {
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(messages.slice(-60)));
      } catch {
        /* Private browsing can disable storage. The conversation still works. */
      }
    }
  }, [messages, ready, storageKey]);
  useEffect(() => {
    if (log.current && follow.current)
      log.current.scrollTop = log.current.scrollHeight;
  }, [messages, pendingQuestion]);

  async function ask(question: string) {
    if (pending || dictating || !question.trim()) return;
    const text = question.trim();
    setError("");
    setPendingQuestion(text);
    setInput("");
    follow.current = true;
    setFollowing(true);
    controller.current = new AbortController();
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.current.signal,
        body: JSON.stringify({
          artworkSlug: work.slug,
          message: text,
          history: messages
            .slice(-8)
            .map(({ role, content }) => ({ role, content })),
        }),
      });
      const result = await response.json();
      if (!response.ok || typeof result.reply !== "string")
        throw new Error(
          result.error || "The guide couldn’t answer. Please try again.",
        );
      setMessages((previous) => [
        ...previous,
        { role: "user", content: text },
        {
          role: "assistant",
          content: result.reply,
          cited: result.sourceIds?.includes("museum-record"),
          answerType: result.answerType,
        },
      ]);
      if (result.mode === "demo" || result.mode === "live")
        setMode(result.mode);
    } catch (caught) {
      setInput(text);
      if (!(caught instanceof Error && caught.name === "AbortError"))
        setError(
          caught instanceof Error
            ? caught.message
            : "Please try again. Your question has been kept.",
        );
    } finally {
      setPendingQuestion(null);
    }
  }

  return (
    <section
      id="artwork-conversation"
      className="art-chat"
      aria-label="Ask about this artwork"
    >
      <header className="art-chat__header">
        <span className="art-chat__avatar" aria-hidden="true">
          a
        </span>
        <div>
          <h2>Gallery guide</h2>
          <p>
            <i className={mode === "demo" ? "is-demo" : ""} />
            {mode === "demo"
              ? "Scripted preview"
              : mode === "live"
                ? "AI conversation"
                : "Connecting…"}
          </p>
        </div>
        <button
          type="button"
          className="art-chat__new"
          disabled={pending || !messages.length}
          aria-label="Start a new artwork conversation"
          title="Clear this artwork’s conversation"
          onClick={() => {
            setMessages([]);
            notes?.forgetThread(`artwork:${work.slug}`);
            setError("");
            follow.current = true;
            setFollowing(true);
          }}
        >
          ↺
        </button>
      </header>
      <MakeNotesLink
        threadId={`artwork:${work.slug}`}
        onPrepare={archiveForNotes}
      />
      <div className="art-chat__history-wrap">
        <div
          ref={log}
          className="art-chat__history"
          role="log"
          aria-live="polite"
          aria-relevant="additions"
          aria-label="Conversation history"
          tabIndex={0}
          onScroll={() => {
            if (!log.current) return;
            const nearEnd =
              log.current.scrollHeight -
                log.current.scrollTop -
                log.current.clientHeight <
              45;
            follow.current = nearEnd;
            setFollowing(nearEnd);
          }}
        >
          <p className="art-chat__date">{work.title}</p>
          <div className="art-chat__bubble art-chat__bubble--assistant art-chat__welcome">
            <span className="sr-only">Gallery guide</span>
            <p>
              What catches your eye?
              <br />
              Ask me about the history, technique, or possible meanings of this
              work.
            </p>
          </div>
          {messages.map((message, index) => (
            <div
              key={index}
              className={`art-chat__bubble art-chat__bubble--${message.role}`}
            >
              <span className="sr-only">
                {message.role === "user" ? "You" : "Gallery guide"}
              </span>
              <p>{message.content}</p>
              {message.role === "assistant" && (
                <AnswerEvidence
                  kind={message.answerType}
                  sources={
                    message.cited
                      ? [
                          {
                            id: "museum-record",
                            label: work.credit,
                            href: work.source,
                            notes: work.story,
                          },
                        ]
                      : []
                  }
                />
              )}
              {message.cited && (
                <a href={work.source} target="_blank" rel="noreferrer">
                  Museum source ↗
                </a>
              )}
              {message.role === "assistant" && (
                <VoiceReply
                  text={message.content}
                  speaker="Gallery guide"
                  contextKey={`${work.slug}:${index}`}
                  disabled={pending}
                />
              )}
            </div>
          ))}
          {pendingQuestion && (
            <>
              <div className="art-chat__bubble art-chat__bubble--user">
                <span className="sr-only">You</span>
                <p>{pendingQuestion}</p>
              </div>
              <div
                className="art-chat__typing"
                role="status"
                aria-label="The gallery guide is thinking"
              >
                <i />
                <i />
                <i />
              </div>
            </>
          )}
        </div>
        {!following && (
          <button
            className="art-chat__latest"
            type="button"
            onClick={() => {
              if (log.current)
                log.current.scrollTo({
                  top: log.current.scrollHeight,
                  behavior: window.matchMedia(
                    "(prefers-reduced-motion: reduce)",
                  ).matches
                    ? "auto"
                    : "smooth",
                });
              follow.current = true;
              setFollowing(true);
            }}
          >
            Latest messages ↓
          </button>
        )}
      </div>
      <div className="art-chat__composer">
        <div className="art-chat__questions" aria-label="Suggested questions">
          {questions.map(({ label, question }) => (
            <button
              key={label}
              type="button"
              disabled={pending}
              onClick={() => ask(question)}
            >
              {label}
              <span>↗</span>
            </button>
          ))}
        </div>
        <form
          className="art-chat__form"
          onSubmit={(event) => {
            event.preventDefault();
            ask(input);
          }}
        >
          <label className="sr-only" htmlFor="artwork-question">
            Ask about {work.title}
          </label>
          <textarea
            id="artwork-question"
            value={input}
            readOnly={pending}
            maxLength={600}
            rows={2}
            placeholder="Ask a question…"
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                ask(input);
              }
            }}
            aria-describedby={
              error ? "artwork-chat-error" : "artwork-chat-note"
            }
          />
          {pending ? (
            <button
              type="button"
              aria-label="Stop response"
              onClick={() => controller.current?.abort()}
            >
              ■
            </button>
          ) : (
            <button
              type="submit"
              aria-label="Send question"
              disabled={!input.trim() || dictating}
            >
              ↑
            </button>
          )}
        </form>
        <VoiceInput
          value={input}
          onChange={setInput}
          contextKey={work.slug}
          disabled={pending || !ready}
          onActiveChange={setDictating}
        />
        {error && (
          <p id="artwork-chat-error" className="art-chat__error" role="alert">
            {error}
          </p>
        )}
        <p id="artwork-chat-note" className="art-chat__note">
          {mode === "demo"
            ? "Prepared notes · not a live AI answer"
            : mode === "live"
              ? "AI can make mistakes · check sources"
              : "History stays in this tab"}
        </p>
      </div>
    </section>
  );
}
