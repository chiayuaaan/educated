"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  assistantEntries,
  assistantStarters,
  getAssistantEntry,
  type AssistantEntry,
} from "@/content/assistant";
import {
  getDiscussionParticipant,
  type ParticipantId,
} from "@/content/discussion";
import { rewardForHref } from "@/content/learning";
import { rewardUnlocked } from "@/lib/learning";
import {
  ASSISTANT_KEY,
  assistantResponseSchema,
  assistantTitle,
  assistantTopicIds,
  readAssistantThreads,
  type AssistantMessage,
  type AssistantThread,
} from "@/lib/assistant";
import { notesLink } from "@/lib/notes";
import { WorldNav } from "./WorldNav";
import { useLearning } from "./LearningProvider";
import { useNotes, useNotesJournal } from "./NotesProvider";
import { RewardIcon } from "./LearningArt";
import { DiscussionPortrait } from "./DiscussionPortrait";
import { VoiceInput, VoiceReply } from "./VoiceControls";

function Mark({ small = false }: { small?: boolean }) {
  return (
    <span
      className={`as-mark ${small ? "as-mark--small" : ""}`}
      aria-hidden="true"
    >
      <RewardIcon kind="spark" />
    </span>
  );
}
function CollectionPicture({ entry }: { entry: AssistantEntry }) {
  const person = entry.personId
    ? getDiscussionParticipant(entry.personId as ParticipantId)
    : null;
  return (
    <span
      className={`as-entry-image ${person ? "is-person" : ""}`}
      aria-hidden="true"
    >
      {person ? (
        <DiscussionPortrait person={person} decorative />
      ) : entry.image ? (
        <img src={entry.image} alt="" loading="lazy" />
      ) : (
        <RewardIcon
          kind={
            entry.id === "space:map"
              ? "compass"
              : entry.id === "space:learn"
                ? "cards"
                : "book"
          }
        />
      )}
    </span>
  );
}
function InlineText({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/(\*\*[^*\n]+\*\*)/g)
        .map((part, i) =>
          part.startsWith("**") && part.endsWith("**") ? (
            <strong key={i}>{part.slice(2, -2)}</strong>
          ) : (
            part
          ),
        )}
    </>
  );
}
function ReplyText({ text }: { text: string }) {
  return (
    <div className="as-reply-text">
      {text.split(/\n\s*\n/).map((paragraph, i) => {
        const lines = paragraph.split("\n");
        return lines.every((line) => /^[-•]\s/.test(line)) ? (
          <ul key={i}>
            {lines.map((line, j) => (
              <li key={j}>
                <InlineText text={line.replace(/^[-•]\s/, "")} />
              </li>
            ))}
          </ul>
        ) : (
          <p key={i}>
            <InlineText text={paragraph} />
          </p>
        );
      })}
    </div>
  );
}
/** Reuses exact pixels from the established character illustrations, not a new style. */
function DeskObjects() {
  return (
    <div className="as-desk-objects" aria-hidden="true">
      <svg className="as-desk-flask" viewBox="372 510 140 198">
        <image
          href="/illustrations/curie-flat-v2.png"
          width="1350"
          height="1165"
        />
      </svg>
      <span className="as-desk-book">
        <RewardIcon kind="book" />
      </span>
      <svg className="as-desk-apple" viewBox="647 395 115 172">
        <image
          href="/illustrations/newton-flat-v2.png"
          width="1312"
          height="1199"
        />
      </svg>
      <span className="as-desk-caption">
        a question is a good place to start
      </span>
    </div>
  );
}
const newThread = (): AssistantThread => ({
  id: crypto.randomUUID(),
  title: "New conversation",
  createdAt: Date.now(),
  updatedAt: Date.now(),
  messages: [],
});

export function LearningAssistant() {
  const notes = useNotes();
  const { state: learning, ready: learningReady } = useLearning();
  const [threads, setThreads] = useState<AssistantThread[]>([]);
  const [active, setActive] = useState<AssistantThread | null>(null);
  const [ready, setReady] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [mode, setMode] = useState<"demo" | "live" | null>(null);
  const [draft, setDraft] = useState("");
  const [dictating, setDictating] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [drawer, setDrawer] = useState(false);
  const [topicPicker, setTopicPicker] = useState(false);
  const [topicSearch, setTopicSearch] = useState("");
  const [topicCategory, setTopicCategory] = useState("All");
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [follow, setFollow] = useState(true);
  const activeRef = useRef<AssistantThread | null>(null);
  const threadsRef = useRef<AssistantThread[]>([]);
  const request = useRef<AbortController | null>(null);
  const locked = useRef(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  const pickerDialog = useRef<HTMLDialogElement>(null);
  const historyDialog = useRef<HTMLDialogElement>(null);
  const confirmDialog = useRef<HTMLDialogElement>(null);
  const remember = notes?.library.remember !== false;
  const topicIds = assistantTopicIds(active);
  const archiveForNotes = useNotesJournal(
    {
      id: `assistant:${active?.id || "new"}`,
      title: active?.title || "Learning assistant",
      category: "Assistant",
      topicIds,
      messages: (active?.messages || []).map((message) => ({
        role: message.role,
        content: message.content,
        speaker: message.role === "user" ? "You" : "Learning assistant",
      })),
    },
    ready && topicIds.length > 0 && remember,
  );

  useEffect(() => {
    let saved: AssistantThread[] = [];
    try {
      saved = readAssistantThreads(localStorage.getItem(ASSISTANT_KEY));
    } catch {
      setStorageAvailable(false);
    }
    const first = saved[0] || newThread();
    threadsRef.current = saved;
    setThreads(saved);
    activeRef.current = first;
    setActive(first);
    setReady(true);
    const abort = new AbortController();
    fetch("/api/assistant", { signal: abort.signal, cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (data.mode === "demo" || data.mode === "live") {
          setMode(data.mode);
          setStatus("");
        }
      })
      .catch(() => {
        if (!abort.signal.aborted)
          setStatus(
            "The connection status is unavailable. You can still try asking a question.",
          );
      });
    const sync = (event: StorageEvent) => {
      if (event.key === ASSISTANT_KEY || event.key === null) {
        const savedThreads = readAssistantThreads(event.newValue);
        threadsRef.current = savedThreads;
        setThreads(savedThreads);
      }
    };
    window.addEventListener("storage", sync);
    return () => {
      abort.abort();
      request.current?.abort();
      window.removeEventListener("storage", sync);
    };
  }, []);
  useEffect(() => {
    if (!input.current) return;
    input.current.style.height = "auto";
    input.current.style.height = `${Math.max(30, Math.min(140, input.current.scrollHeight))}px`;
  }, [draft]);
  useEffect(() => {
    if (log.current && following.current)
      log.current.scrollTop = log.current.scrollHeight;
  }, [active?.messages.length, pending, active?.id]);
  useEffect(() => {
    if (topicPicker && !pickerDialog.current?.open)
      pickerDialog.current?.showModal();
    else if (!topicPicker && pickerDialog.current?.open)
      pickerDialog.current.close();
  }, [topicPicker]);
  useEffect(() => {
    if (drawer && !historyDialog.current?.open)
      historyDialog.current?.showModal();
    else if (!drawer && historyDialog.current?.open)
      historyDialog.current.close();
  }, [drawer]);
  useEffect(() => {
    if (deleteId && !confirmDialog.current?.open)
      confirmDialog.current?.showModal();
    else if (!deleteId && confirmDialog.current?.open)
      confirmDialog.current.close();
  }, [deleteId]);
  function persist(next: AssistantThread, force = false) {
    let latest = threadsRef.current;
    if (remember || force)
      try {
        latest = readAssistantThreads(localStorage.getItem(ASSISTANT_KEY));
      } catch {
        /* memory only */
      }
    const merged = [
      next,
      ...latest.filter((thread) => thread.id !== next.id),
    ].slice(0, 30);
    threadsRef.current = merged;
    setThreads(merged);
    if (remember || force)
      try {
        localStorage.setItem(
          ASSISTANT_KEY,
          JSON.stringify({ version: 1, threads: merged }),
        );
        setStorageAvailable(true);
      } catch {
        setStorageAvailable(false);
      }
  }
  function cancel() {
    request.current?.abort();
    request.current = null;
    locked.current = false;
    setPending(null);
  }
  function openThread(thread: AssistantThread) {
    cancel();
    activeRef.current = thread;
    setActive(thread);
    setDraft("");
    setError("");
    setStatus("");
    following.current = true;
    setFollow(true);
    setDrawer(false);
    setRenaming(null);
  }
  function startChat() {
    openThread(newThread());
    setTimeout(() => input.current?.focus(), 0);
  }
  function choosePrompt(question: string) {
    setDraft(question);
    setTopicPicker(false);
    setTopicSearch("");
    setStatus("");
    input.current?.focus();
  }
  async function ask(event?: FormEvent, question?: string) {
    event?.preventDefault();
    const message = (question || draft).trim();
    if (
      !ready ||
      dictating ||
      !activeRef.current ||
      locked.current ||
      !message ||
      message.length > 1000
    )
      return;
    const thread = activeRef.current;
    const abort = new AbortController();
    request.current = abort;
    locked.current = true;
    setPending(message);
    setDraft("");
    setError("");
    setStatus("");
    following.current = true;
    setFollow(true);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: abort.signal,
        body: JSON.stringify({
          message,
          history: thread.messages
            .slice(-12)
            .map(({ role, content }) => ({ role, content })),
        }),
      });
      const result = await response.json();
      if (!response.ok)
        throw Error(
          result.error || "The assistant couldn’t answer. Please try again.",
        );
      const parsed = assistantResponseSchema.safeParse(result);
      if (!parsed.success)
        throw Error(
          "The reply arrived in an unreadable format. Your question has been kept.",
        );
      if (abort.signal.aborted || activeRef.current?.id !== thread.id) return;
      const value = parsed.data;
      const messages: AssistantMessage[] = [
        ...thread.messages,
        { id: crypto.randomUUID(), role: "user", content: message },
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: value.answer.reply,
          answer: value.answer,
          sources: value.sources,
          mode: value.mode,
        },
      ];
      const next = {
        ...thread,
        title: thread.messages.length ? thread.title : assistantTitle(message),
        updatedAt: Date.now(),
        messages: messages.slice(-40),
      };
      activeRef.current = next;
      setActive(next);
      persist(next);
      setMode(value.mode);
    } catch (cause) {
      if (!abort.signal.aborted && activeRef.current?.id === thread.id) {
        setDraft((current) => current || message);
        setError(
          cause instanceof Error
            ? cause.message
            : "The reply couldn’t finish. Please try again.",
        );
      }
    } finally {
      if (request.current === abort) {
        request.current = null;
        locked.current = false;
        setPending(null);
      }
    }
  }
  function stopReply() {
    const question = pending;
    cancel();
    if (question) setDraft((current) => current || question);
    setStatus("Stopped. Your question is back in the message box.");
  }
  function rename(thread: AssistantThread) {
    const title = renameValue.trim();
    if (!title) return;
    const next = { ...thread, title: title.slice(0, 80) };
    persist(next, true);
    if (activeRef.current?.id === next.id) {
      activeRef.current = next;
      setActive(next);
    }
    setRenaming(null);
  }
  function removeThread() {
    if (!deleteId) return;
    let latest = threadsRef.current;
    try {
      latest = readAssistantThreads(localStorage.getItem(ASSISTANT_KEY));
    } catch {
      /* memory fallback */
    }
    const next = latest.filter((t) => t.id !== deleteId);
    threadsRef.current = next;
    setThreads(next);
    try {
      localStorage.setItem(
        ASSISTANT_KEY,
        JSON.stringify({ version: 1, threads: next }),
      );
    } catch {
      setStorageAvailable(false);
    }
    notes?.forgetThread(`assistant:${deleteId}`);
    if (activeRef.current?.id === deleteId) openThread(next[0] || newThread());
    setDeleteId(null);
    setStatus(
      "Removed this chat and its notes-studio conversation copy. Saved note decks are unchanged.",
    );
  }
  async function copyReply(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Reply copied.");
    } catch {
      setStatus(
        "Clipboard access is unavailable. You can select the reply text to copy it.",
      );
    }
  }
  function destination(entry: AssistantEntry) {
    const reward = rewardForHref(entry.href);
    return reward && (!learningReady || !rewardUnlocked(learning, reward.id))
      ? {
          href: `/collection?focus=${reward.id}`,
          action: "Unlock in your collection",
          locked: true,
        }
      : { href: entry.href, action: entry.action, locked: false };
  }
  const matchingThreads = threads.filter((thread) =>
    thread.title.toLocaleLowerCase().includes(search.toLocaleLowerCase()),
  );
  const historyContent = (mobile = false) => (
    <div className="as-history-content">
      <header>
        <span>
          <Mark small /> Your space
        </span>
        {mobile && (
          <button
            aria-label="Close assistant history"
            onClick={() => setDrawer(false)}
          >
            ×
          </button>
        )}
      </header>
      <button className="as-new-chat" onClick={startChat}>
        <span>＋</span>New chat
        <RewardIcon kind="spark" />
      </button>
      <label className="as-history-search">
        <span aria-hidden="true">⌕</span>
        <input
          aria-label={
            mobile ? "Search conversations on mobile" : "Search conversations"
          }
          placeholder="Search your chats"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      <div className="as-history-explore">
        <Link href="/people">
          <RewardIcon kind="eye" />
          People
        </Link>
        <Link href="/artwork">
          <RewardIcon kind="star" />
          Art
        </Link>
        <Link href="/events">
          <RewardIcon kind="compass" />
          Events
        </Link>
      </div>
      <div className="as-history-list">
        <p>YOUR CONVERSATIONS</p>
        {!threads.length && (
          <div className="as-history-empty">
            <span>“ ”</span>
            <p>
              A question today.
              <br />A new idea tomorrow.
            </p>
          </div>
        )}
        {search && !matchingThreads.length && (
          <p className="as-search-empty">No chats match “{search}”.</p>
        )}
        {matchingThreads.map((thread) => (
          <div
            className={`as-history-row ${active?.id === thread.id ? "is-active" : ""}`}
            key={thread.id}
          >
            {renaming === thread.id ? (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  rename(thread);
                }}
              >
                <input
                  autoFocus
                  aria-label="Conversation title"
                  value={renameValue}
                  maxLength={80}
                  onChange={(e) => setRenameValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setRenaming(null);
                  }}
                />
                <button type="submit" aria-label="Save conversation title">
                  ✓
                </button>
                <button
                  type="button"
                  aria-label="Cancel renaming"
                  onClick={() => setRenaming(null)}
                >
                  ×
                </button>
              </form>
            ) : (
              <>
                <button
                  className="as-history-open"
                  onClick={() => openThread(thread)}
                  aria-current={active?.id === thread.id ? "page" : undefined}
                >
                  <span>{thread.title}</span>
                  <small>
                    {new Date(thread.updatedAt).toLocaleDateString(undefined, {
                      day: "numeric",
                      month: "short",
                    })}
                  </small>
                </button>
                <div className="as-history-actions">
                  <button
                    aria-label={`Rename ${thread.title}`}
                    onClick={() => {
                      setRenaming(thread.id);
                      setRenameValue(thread.title);
                    }}
                  >
                    ✎
                  </button>
                  <button
                    aria-label={`Delete ${thread.title}`}
                    onClick={() => setDeleteId(thread.id)}
                  >
                    ×
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
      <footer>
        <Link href="/field-notes">
          <RewardIcon kind="book" />
          <span>
            Your field notes<small>Keep the interesting bits</small>
          </span>
          <span>↗</span>
        </Link>
        <label>
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => notes?.setRemember(e.target.checked)}
          />
          <span>Save new chats on this device</span>
        </label>
        <p>
          Latest 30 chats. No account sync.
          <br />
          Avoid private or sensitive information.
        </p>
        <div className="as-palette" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
      </footer>
    </div>
  );

  return (
    <main className="as-shell">
      <WorldNav inline current="assistant" />
      <div className="as-app">
        <aside className="as-sidebar" aria-label="Learning assistant history">
          {historyContent()}
        </aside>
        <section className="as-chat" aria-label="AI learning assistant">
          <header className="as-chat-header">
            <div>
              <button
                className="as-mobile-history"
                aria-label="Open assistant history"
                onClick={() => setDrawer(true)}
              >
                ☰
              </button>
              <h1>
                Ask Educated<span>?</span>
              </h1>
              <span className="as-version">Learning assistant</span>
            </div>
            <div>
              <span
                className={`as-connection ${mode === "live" ? "is-live" : ""}`}
              >
                <i />
                {mode === "live"
                  ? "AI connected"
                  : mode === "demo"
                    ? "Prepared preview"
                    : "Connecting…"}
              </span>
              {!!active?.messages.length && topicIds.length > 0 && (
                <Link
                  className="as-notes-link"
                  href={notesLink(`assistant:${active.id}`)}
                  onClick={archiveForNotes}
                  title="Notes follow up to four recent topics"
                >
                  Make notes <span>↗</span>
                </Link>
              )}
            </div>
          </header>
          {(!storageAvailable || notes?.storageAvailable === false) && (
            <p className="as-storage-warning" role="status">
              Browser storage is unavailable. This chat is temporary. Copy
              important replies before leaving.
            </p>
          )}
          {!remember && (
            <p className="as-temporary">
              Temporary mode · New messages are kept only for this visit unless
              you explicitly make notes.
            </p>
          )}
          <div
            className={`as-chat-scroll ${!active?.messages.length && !pending ? "is-welcome" : ""}`}
            ref={log}
            tabIndex={0}
            aria-label="Conversation messages"
            onScroll={() => {
              if (!log.current) return;
              const nearEnd =
                log.current.scrollHeight -
                  log.current.scrollTop -
                  log.current.clientHeight <
                90;
              following.current = nearEnd;
              setFollow(nearEnd);
            }}
          >
            {!active?.messages.length && !pending ? (
              <section
                className="as-welcome"
                aria-labelledby="as-welcome-title"
              >
                <DeskObjects />
                <p className="as-welcome-eyebrow">A LITTLE CURIOUS?</p>
                <h2 id="as-welcome-title">
                  What would you like
                  <br />
                  to <span>explore today?</span>
                </h2>
                <p>
                  Ask a question. Connect the dots.
                  <br className="as-welcome-break" /> Find somewhere interesting
                  to go next.
                </p>
                <div className="as-starters">
                  {assistantStarters.map((starter) => (
                    <button
                      className={`as-starter as-tone-${starter.tone}`}
                      key={starter.label}
                      disabled={!ready}
                      onClick={() => ask(undefined, starter.question)}
                    >
                      <RewardIcon kind={starter.icon} />
                      <span>
                        <strong>{starter.label}</strong>
                        <small>{starter.question}</small>
                      </span>
                      <span aria-hidden="true">↗</span>
                    </button>
                  ))}
                </div>
              </section>
            ) : (
              <div
                className="as-transcript"
                role="log"
                aria-live="polite"
                aria-relevant="additions"
              >
                {active?.messages.map((message) =>
                  message.role === "user" ? (
                    <article
                      className="as-message as-message--user"
                      key={message.id}
                    >
                      <span className="sr-only">You</span>
                      <p>{message.content}</p>
                    </article>
                  ) : (
                    <article
                      className="as-message as-message--assistant"
                      key={message.id}
                    >
                      <div className="as-assistant-signature">
                        <Mark small />
                        <span>
                          Educated<span>?</span>
                        </span>
                      </div>
                      <ReplyText text={message.content} />
                      <VoiceReply
                        text={message.content}
                        speaker="Learning assistant"
                        contextKey={`${active?.id}:${message.id}`}
                        disabled={Boolean(pending)}
                      />
                      {!!message.answer?.suggestions.length && (
                        <section
                          className="as-explorations"
                          aria-label="Explore related learning content"
                        >
                          <p>TAKE YOUR CURIOSITY FURTHER</p>
                          <div>
                            {message.answer.suggestions.map((suggestion) => {
                              const entry = getAssistantEntry(suggestion.id)!;
                              const target = destination(entry);
                              return (
                                <Link
                                  key={suggestion.id}
                                  className={`as-explore-card as-kind-${entry.category.toLowerCase().replace(" ", "-")}`}
                                  href={target.href}
                                >
                                  <CollectionPicture entry={entry} />
                                  <div>
                                    <small>
                                      {entry.category}
                                      {target.locked ? " · LOCKED" : ""}
                                    </small>
                                    <strong>{entry.title}</strong>
                                    <p>{suggestion.reason}</p>
                                    <span>{target.action} ↗</span>
                                  </div>
                                </Link>
                              );
                            })}
                          </div>
                        </section>
                      )}
                      <div className="as-message-tools">
                        <button
                          aria-label="Copy assistant reply"
                          onClick={() => copyReply(message.content)}
                        >
                          ⧉ <span>Copy</span>
                        </button>
                        {!!message.sources?.length && (
                          <details>
                            <summary>
                              Sources ({message.sources.length})
                            </summary>
                            <div>
                              {message.sources.map((source) => (
                                <a
                                  key={source.id}
                                  href={source.href}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  {source.label} ↗
                                </a>
                              ))}
                            </div>
                          </details>
                        )}
                        <span>
                          {message.mode === "demo"
                            ? "Prepared notes"
                            : "AI explanation"}
                        </span>
                      </div>
                    </article>
                  ),
                )}
                {pending && (
                  <>
                    <article className="as-message as-message--user">
                      <span className="sr-only">You</span>
                      <p>{pending}</p>
                    </article>
                    <div className="as-thinking" role="status">
                      <Mark small />
                      <span>
                        Connecting the ideas
                        <i />
                        <i />
                        <i />
                      </span>
                    </div>
                  </>
                )}
                {!pending && active?.messages.at(-1)?.answer?.followUp && (
                  <button
                    className="as-follow-up"
                    onClick={() =>
                      ask(undefined, active.messages.at(-1)!.answer!.followUp)
                    }
                  >
                    <span>Keep wondering</span>
                    {active.messages.at(-1)!.answer!.followUp}
                    <span aria-hidden="true">↗</span>
                  </button>
                )}
              </div>
            )}
          </div>
          <div className="as-composer-zone">
            {!follow && !!active?.messages.length && (
              <button
                className="as-jump"
                onClick={() => {
                  following.current = true;
                  setFollow(true);
                  log.current?.scrollTo({
                    top: log.current.scrollHeight,
                    behavior: "smooth",
                  });
                }}
              >
                ↓ Latest reply
              </button>
            )}
            <div className="as-feedback" aria-live="polite">
              {error && <p role="alert">{error}</p>}
              {status && <p role="status">{status}</p>}
            </div>
            <form
              className={`as-composer ${pending ? "is-pending" : ""}`}
              onSubmit={ask}
            >
              <label htmlFor="assistant-question" className="sr-only">
                Ask the learning assistant
              </label>
              <textarea
                id="assistant-question"
                ref={input}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Ask about a person, a painting, a moment in time…"
                maxLength={1000}
                rows={1}
                disabled={!ready}
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    !event.shiftKey &&
                    !event.nativeEvent.isComposing
                  ) {
                    event.preventDefault();
                    void ask();
                  }
                }}
              />
              <div className="as-composer-bottom">
                <button
                  type="button"
                  className="as-topic-button"
                  aria-haspopup="dialog"
                  onClick={() => setTopicPicker(true)}
                >
                  <span>＋</span> Explore topics
                </button>
                <span className="as-input-hint">
                  {draft.length > 800
                    ? `${draft.length}/1000`
                    : "Enter to send"}
                </span>
                {pending ? (
                  <button
                    type="button"
                    className="as-send as-send--stop"
                    aria-label="Stop assistant reply"
                    onClick={stopReply}
                  >
                    ■
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="as-send"
                    aria-label="Send to learning assistant"
                    disabled={!ready || !draft.trim() || dictating}
                  >
                    ↑
                  </button>
                )}
              </div>
            </form>
            <VoiceInput
              value={draft}
              onChange={setDraft}
              maxLength={1000}
              contextKey={active?.id ?? "assistant-new"}
              disabled={!ready || Boolean(pending)}
              onActiveChange={setDictating}
            />
            <p className="as-footer-note">
              {mode === "demo"
                ? "Prepared preview. Connect OpenAI on the server for flexible, collection-based answers."
                : "AI can make mistakes. Check the sources. No live web search."}
              <span>Keep asking good questions.</span>
            </p>
          </div>
        </section>
      </div>
      <dialog
        ref={historyDialog}
        className="as-history-dialog"
        aria-label="Your assistant conversations"
        onClose={() => setDrawer(false)}
        onCancel={() => setDrawer(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setDrawer(false);
        }}
      >
        {historyContent(true)}
      </dialog>
      <dialog
        ref={pickerDialog}
        className="as-topic-dialog"
        aria-labelledby="as-topic-title"
        onClose={() => setTopicPicker(false)}
        onCancel={() => setTopicPicker(false)}
      >
        <div>
          <header>
            <div>
              <p>START SOMEWHERE INTERESTING</p>
              <h2 id="as-topic-title">Follow your curiosity.</h2>
            </div>
            <button
              aria-label="Close topic picker"
              onClick={() => setTopicPicker(false)}
            >
              ×
            </button>
          </header>
          <input
            aria-label="Search collection topics"
            placeholder="Find a person, event, artwork or learning space"
            value={topicSearch}
            onChange={(e) => setTopicSearch(e.target.value)}
          />
          <div className="as-topic-filters">
            {["All", "People", "Artwork", "Events", "Learning space"].map(
              (category) => (
                <button
                  key={category}
                  aria-pressed={topicCategory === category}
                  onClick={() => setTopicCategory(category)}
                >
                  {category}
                </button>
              ),
            )}
          </div>
          <div className="as-topic-list">
            {assistantEntries
              .filter(
                (entry) =>
                  (topicCategory === "All" ||
                    entry.category === topicCategory) &&
                  `${entry.title} ${entry.subtitle}`
                    .toLocaleLowerCase()
                    .includes(topicSearch.toLocaleLowerCase()),
              )
              .map((entry) => (
                <button
                  key={entry.id}
                  onClick={() => choosePrompt(`Tell me about ${entry.title}.`)}
                >
                  <CollectionPicture entry={entry} />
                  <span>
                    <strong>{entry.title}</strong>
                    <small>
                      {entry.category} · {entry.subtitle}
                    </small>
                  </span>
                  <span>↗</span>
                </button>
              ))}
          </div>
          <p className="as-topic-help">
            Picking a topic adds a question to the message box. You decide when
            to send.
          </p>
        </div>
      </dialog>
      <dialog
        ref={confirmDialog}
        className="as-confirm"
        aria-labelledby="as-delete-title"
        onClose={() => setDeleteId(null)}
        onCancel={() => setDeleteId(null)}
      >
        <div>
          <h2 id="as-delete-title">Delete this conversation?</h2>
          <p>
            This removes the chat and its conversation copy in the notes studio
            from this browser. Saved note decks stay unchanged. This cannot be
            undone.
          </p>
          <div>
            <button onClick={() => setDeleteId(null)}>Keep it</button>
            <button onClick={removeThread}>Delete chat</button>
          </div>
        </div>
      </dialog>
    </main>
  );
}
