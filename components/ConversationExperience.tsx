"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import type { ConversationPerson } from "@/content/conversations";
import { emotionSchema, type Emotion } from "@/lib/chat-schema";
import { RoomBackdrop } from "@/components/RoomBackdrop";
import { WorldNav } from "./WorldNav";
import { useNotesJournal } from "./NotesProvider";
import { MakeNotesLink } from "./MakeNotesLink";
import { AnswerEvidence } from "./AnswerEvidence";
import { normalizeAnswerType, type AnswerType } from "@/lib/evidence";
import { readPrefilledQuestion } from "@/lib/learning-links";
import { VoiceInput, VoiceReply } from "./VoiceControls";

type Message = {
  role: "user" | "assistant";
  content: string;
  sourceIds?: string[];
  answerType?: AnswerType;
};
type Reply = {
  reply: string;
  emotion: Emotion;
  sourceIds: string[];
  answerType?: AnswerType;
};
type Phase = "idle" | "waiting" | "speaking" | "reading";

const frames: Record<Emotion, string> = {
  neutral: "0% 0%",
  thinking: "100% 0%",
  surprised: "0% 100%",
  speaking: "100% 100%",
};

function RoomDrawing() {
  return (
    <RoomBackdrop
      className="conversation-room__drawing"
      kind="politics"
      individual
    />
  );
}

export function ConversationExperience({
  person,
}: {
  person: ConversationPerson;
}) {
  const [introVisible, setIntroVisible] = useState(true);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [mode, setMode] = useState<"checking" | "demo" | "live">("checking");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [reply, setReply] = useState<Reply | null>(null);
  const [shown, setShown] = useState(0);
  const [holdingBubble, setHoldingBubble] = useState(false);
  const [voicePlaying, setVoicePlaying] = useState(false);
  const [dictating, setDictating] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const historyEndRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<AbortController | null>(null);
  const pendingRef = useRef(false);
  const archiveForNotes = useNotesJournal({
    id: `person:${person.slug}`,
    title: person.name,
    category: "People",
    topicIds: [`person:${person.slug}`],
    messages: messages.slice(-40).map(({ role, content }) => ({
      role,
      content,
      speaker: role === "user" ? "You" : `${person.shortName} (AI recreation)`,
    })),
  });

  useEffect(() => {
    setInput(readPrefilledQuestion());
    const controller = new AbortController();
    fetch("/api/chat", { signal: controller.signal, cache: "no-store" })
      .then((response) => response.json())
      .then((data) => setMode(data.mode === "live" ? "live" : "demo"))
      .catch(() => {});
    return () => {
      controller.abort();
      requestRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (historyOpen && dialog && !dialog.open) dialog.showModal();
    else if (!historyOpen && dialog?.open) dialog.close();
  }, [historyOpen]);

  useEffect(() => {
    if (historyOpen) historyEndRef.current?.scrollIntoView({ block: "end" });
  }, [messages, historyOpen]);

  useEffect(() => {
    if (!reply || phase !== "speaking") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(reply.reply.length);
      setPhase("reading");
      return;
    }
    let position = 0;
    const timer = window.setInterval(() => {
      position = Math.min(position + 3, reply.reply.length);
      setShown(position);
      if (position === reply.reply.length) {
        window.clearInterval(timer);
        setPhase("reading");
      }
    }, 22);
    return () => window.clearInterval(timer);
  }, [reply, phase]);

  useEffect(() => {
    if (phase !== "reading" || !reply || holdingBubble || voicePlaying) return;
    const timer = window.setTimeout(
      () => setPhase("idle"),
      Math.min(24_000, Math.max(9_000, reply.reply.length * 55)),
    );
    return () => window.clearTimeout(timer);
  }, [phase, reply, holdingBubble, voicePlaying]);

  async function sendMessage(event?: FormEvent, question?: string) {
    event?.preventDefault();
    const message = (question ?? input).trim();
    if (!message || message.length > 600 || pendingRef.current || dictating)
      return;
    pendingRef.current = true;
    const controller = new AbortController();
    requestRef.current = controller;
    setInput("");
    setError(null);
    setHoldingBubble(false);
    setReply(null);
    setShown(0);
    setPhase("waiting");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          personSlug: person.slug,
          message,
          history: messages
            .slice(-8)
            .map(({ role, content }) => ({ role, content })),
        }),
        signal: controller.signal,
      });
      const data = await response.json();
      if (!response.ok || typeof data.reply !== "string" || !data.reply.trim())
        throw new Error(data.error || "No reply arrived. Please try again.");
      const nextReply: Reply = {
        answerType: normalizeAnswerType(
          data.answerType,
          Array.isArray(data.sourceIds) ? data.sourceIds : [],
        ),
        reply: data.reply,
        emotion: emotionSchema.safeParse(data.emotion).success
          ? data.emotion
          : "speaking",
        sourceIds: Array.isArray(data.sourceIds)
          ? data.sourceIds.filter((id: unknown) =>
              person.sources.some((source) => source.id === id),
            )
          : [],
      };
      setMode(data.mode === "live" ? "live" : "demo");
      setMessages((current) =>
        [
          ...current,
          { role: "user" as const, content: message },
          {
            role: "assistant" as const,
            content: nextReply.reply,
            sourceIds: nextReply.sourceIds,
            answerType: nextReply.answerType,
          },
        ].slice(-40),
      );
      setReply(nextReply);
      setPhase("speaking");
    } catch (cause) {
      if (!controller.signal.aborted)
        setError(
          cause instanceof Error
            ? cause.message
            : "The conversation paused. Please try again.",
        );
      setInput((draft) => draft || message);
      setPhase("idle");
    } finally {
      pendingRef.current = false;
      requestRef.current = null;
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      void sendMessage();
    }
  }

  const bubbleVisible = (phase === "speaking" || phase === "reading") && reply;
  const emotion: Emotion =
    phase === "waiting"
      ? "thinking"
      : voicePlaying
        ? "speaking"
        : bubbleVisible
          ? reply.emotion
          : "neutral";
  const activeSources = person.sources.filter((source) =>
    reply?.sourceIds.includes(source.id),
  );

  return (
    <main
      className={`conversation-room ${introVisible ? "" : "conversation-room--focus"}`}
    >
      <WorldNav current="people" />
      <div className="conversation-room__nav conversation-room__nav--context">
        <Link href="/people" className="conversation-room__back">
          <span>←</span> People
        </Link>
        <div className="conversation-room__tools">
          <button
            type="button"
            aria-expanded={introVisible}
            aria-controls="conversation-intro"
            onClick={() => setIntroVisible((visible) => !visible)}
          >
            {introVisible ? "Hide intro" : "Show intro"}{" "}
            <span aria-hidden="true">{introVisible ? "−" : "+"}</span>
          </button>
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            aria-haspopup="dialog"
            aria-label="Open conversation history"
          >
            Conversation <span aria-hidden="true">↗</span>
          </button>
        </div>
      </div>

      <section
        className="conversation-room__stage"
        aria-label={`A conversation with ${person.name}`}
      >
        <RoomDrawing />
        <div className="conversation-room__era">
          <span>01 / AN ENCOUNTER</span>
          <p>
            {person.location}
            <i />
            {person.era}
          </p>
        </div>

        <div
          className={`conversation-character conversation-character--${emotion}`}
          role="img"
          aria-label={`${person.name}, ${emotion === "neutral" ? "listening" : emotion}`}
        >
          <div className="conversation-character__shadow" />
          <div
            className="conversation-character__sprite"
            style={{ backgroundPosition: frames[emotion] }}
          />
        </div>

        {phase === "waiting" && (
          <div
            className="conversation-thinking"
            role="status"
            aria-label="Donald is thinking"
          >
            <i />
            <i />
            <i />
            <span>Thinking</span>
          </div>
        )}

        {bubbleVisible && (
          <div
            className="conversation-bubble"
            onMouseEnter={() => setHoldingBubble(true)}
            onMouseLeave={() => setHoldingBubble(false)}
            onFocus={() => setHoldingBubble(true)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget))
                setHoldingBubble(false);
            }}
          >
            <div className="conversation-bubble__top">
              <span>DONALD</span>
              <button
                type="button"
                onClick={() => {
                  setHoldingBubble(false);
                  setPhase("idle");
                }}
                aria-label="Dismiss reply"
              >
                ×
              </button>
            </div>
            <p aria-hidden="true">
              {reply.reply.slice(0, shown)}
              {phase === "speaking" && (
                <i className="conversation-bubble__cursor" />
              )}
            </p>
            <span className="sr-only" role="status">
              {reply.reply}
            </span>
            <div className="conversation-bubble__foot">
              {phase === "speaking" ? (
                <button
                  type="button"
                  onClick={() => {
                    setShown(reply.reply.length);
                    setPhase("reading");
                  }}
                >
                  Show full reply ↓
                </button>
              ) : (
                <span>Take your time. Hover to keep this open.</span>
              )}
              {activeSources.length > 0 && (
                <button type="button" onClick={() => setHistoryOpen(true)}>
                  Sources ↗
                </button>
              )}
            </div>
            <VoiceReply
              text={reply.reply}
              speaker={person.name}
              contextKey={person.slug}
              onPlaybackChange={(playing) => {
                setVoicePlaying(playing);
                if (playing) {
                  setShown(reply.reply.length);
                  setPhase("reading");
                }
              }}
            />
            <AnswerEvidence
              kind={reply.answerType}
              onOpenChange={setHoldingBubble}
              sources={activeSources}
              reconstructed
            />
          </div>
        )}

        {introVisible && (
          <aside
            className="conversation-intro"
            id="conversation-intro"
            aria-labelledby="conversation-name"
          >
            <p className="conversation-intro__eyebrow">
              THE PERSON BEHIND THE NAME
            </p>
            <h1 id="conversation-name">
              Donald
              <br />
              <span>
                Trump<span className="conversation-intro__dot">.</span>
              </span>
            </h1>
            <p className="conversation-intro__role">{person.role}</p>
            <p className="conversation-intro__description">{person.intro}</p>
            <div className="conversation-intro__themes">
              {person.themes.map((theme) => (
                <span key={theme}>{theme}</span>
              ))}
            </div>
            <p className="conversation-intro__invitation">
              History is a conversation.
              <br />
              Ask your first question. <span>↙</span>
            </p>
          </aside>
        )}

        {!introVisible && (
          <h1 className="sr-only">Conversation with Donald Trump</h1>
        )}
        <div className="conversation-character__caption">
          <span className={phase === "waiting" ? "is-thinking" : ""} />
          {phase === "waiting"
            ? "Considering your question"
            : phase === "speaking"
              ? "Speaking"
              : phase === "reading"
                ? "Replying"
                : "Listening to you"}
        </div>
      </section>

      <div className="conversation-composer">
        {messages.length === 0 && phase !== "waiting" && (
          <div
            className="conversation-suggestions"
            aria-label="Conversation starters"
          >
            {person.suggestions.map((question) => (
              <button
                type="button"
                key={question}
                onClick={() => void sendMessage(undefined, question)}
              >
                {question}
                <span>↗</span>
              </button>
            ))}
          </div>
        )}
        {error && (
          <p className="conversation-error" role="alert">
            {error}
          </p>
        )}
        <form
          onSubmit={(event) => void sendMessage(event)}
          className="conversation-composer__form"
        >
          <label htmlFor="conversation-question">YOUR TURN</label>
          <textarea
            ref={inputRef}
            id="conversation-question"
            aria-label="Your question for Donald Trump"
            rows={1}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="What would you like to ask Donald?"
            maxLength={600}
            aria-describedby="conversation-input-help"
          />
          {phase === "waiting" ? (
            <button
              className="conversation-send"
              type="button"
              onClick={() => requestRef.current?.abort()}
              aria-label="Cancel reply"
            >
              ■
            </button>
          ) : (
            <button
              className="conversation-send"
              type="submit"
              disabled={!input.trim() || dictating}
              aria-label="Send question"
            >
              ↑
            </button>
          )}
        </form>
        <VoiceInput
          value={input}
          onChange={setInput}
          contextKey={person.slug}
          disabled={phase === "waiting"}
          onActiveChange={setDictating}
        />
        <div className="conversation-composer__meta">
          <span className="conversation-mode" data-mode={mode}>
            {mode === "demo"
              ? "Scripted demo"
              : mode === "live"
                ? "OpenAI connected"
                : "Checking connection"}
            <i />
            AI recreation
          </span>
          <span id="conversation-input-help">
            Enter to send · Shift + Enter for a new line
          </span>
          {reply && phase === "idle" && (
            <button
              type="button"
              onClick={() => {
                setShown(reply.reply.length);
                setPhase("reading");
              }}
            >
              Read last reply ↗
            </button>
          )}
        </div>
      </div>

      <dialog
        ref={dialogRef}
        className="conversation-history"
        aria-labelledby="conversation-history-title"
        onCancel={() => setHistoryOpen(false)}
        onClose={() => setHistoryOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setHistoryOpen(false);
        }}
      >
        <div className="conversation-history__inner">
          <header>
            <div>
              <p>DONALD TRUMP · JANUARY 2017</p>
              <h2 id="conversation-history-title">Your conversation</h2>
            </div>
            <button
              type="button"
              aria-label="Close conversation history"
              onClick={() => setHistoryOpen(false)}
            >
              ×
            </button>
          </header>
          <MakeNotesLink
            threadId={`person:${person.slug}`}
            onPrepare={archiveForNotes}
          />
          <div className="conversation-history__messages">
            {messages.length === 0 && (
              <p className="conversation-history__empty">
                A good question is where it begins.
              </p>
            )}
            {messages.map((message, index) => (
              <article
                className={`conversation-history__message conversation-history__message--${message.role}`}
                key={index}
              >
                <span>
                  {message.role === "user" ? "YOU" : "DONALD · AI RECREATION"}
                </span>
                <p>{message.content}</p>
                {message.role === "assistant" && (
                  <AnswerEvidence
                    kind={message.answerType}
                    sources={person.sources.filter((s) =>
                      message.sourceIds?.includes(s.id),
                    )}
                    reconstructed
                  />
                )}
                {message.sourceIds?.map((id) => {
                  const source = person.sources.find((item) => item.id === id);
                  return source ? (
                    <a
                      key={id}
                      href={source.href}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {source.label} ↗
                    </a>
                  ) : null;
                })}
              </article>
            ))}
            <div ref={historyEndRef} />
          </div>
          <details className="conversation-history__sources">
            <summary>The historical record</summary>
            <p>
              Public statements through {person.era}. Replies are generated
              interpretations, not quotations or private memories.
            </p>
            {person.sources.map((source) => (
              <a
                key={source.id}
                href={source.href}
                target="_blank"
                rel="noreferrer"
              >
                {source.label} <span>{source.date} ↗</span>
              </a>
            ))}
          </details>
          {mode === "demo" && (
            <p className="conversation-history__demo">
              Demo mode uses a few written examples. Connect OpenAI to ask your
              own questions.
            </p>
          )}
        </div>
      </dialog>
    </main>
  );
}
