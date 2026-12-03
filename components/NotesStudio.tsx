"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getNoteTopic, noteTopics, type NoteTopic } from "@/content/notes";
import {
  getDiscussionParticipant,
  type ParticipantId,
} from "@/content/discussion";
import { rewardForHref } from "@/content/learning";
import { rewardUnlocked } from "@/lib/learning";
import {
  noteContentSchema,
  noteDeckSchema,
  type NoteDeck,
  type NotesRequest,
} from "@/lib/notes";
import { noteFilename, notesHtml } from "@/lib/notes-export";
import { useNotes } from "./NotesProvider";
import { useLearning } from "./LearningProvider";
import { DiscussionPortrait } from "./DiscussionPortrait";
import { WorldNav } from "./WorldNav";
import { NotesRevision } from "./RevisionPractice";

function TopicPicture({ topic }: { topic: NoteTopic }) {
  if (topic.personId) {
    const person = getDiscussionParticipant(topic.personId as ParticipantId);
    return person ? <DiscussionPortrait person={person} decorative /> : null;
  }
  return topic.image ? (
    <img src={topic.image} alt="" />
  ) : (
    <span aria-hidden="true">▤</span>
  );
}
function downloadFile(content: string, filename: string) {
  const url = URL.createObjectURL(
    new Blob([content], { type: "text/html;charset=utf-8" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
async function exportImage(topicId: string) {
  const image = getNoteTopic(topicId)?.image;
  if (!image || !image.startsWith("/") || image.startsWith("//"))
    return undefined;
  try {
    const response = await fetch(image);
    if (!response.ok) return undefined;
    const blob = await response.blob();
    if (blob.size > 3_000_000 || !/^image\/(png|jpeg|webp)$/.test(blob.type))
      return undefined;
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return undefined;
  }
}

export function NotesStudio({
  initialThread,
  initialTopic,
}: {
  initialThread?: string;
  initialTopic?: string;
}) {
  const notes = useNotes()!;
  const { state: learning, ready: learningReady } = useLearning();
  const { library, ready, storageAvailable } = notes;
  const [section, setSection] = useState<"history" | "topics" | "saved">(
    "history",
  );
  const [search, setSearch] = useState("");
  const [selectedThreads, setSelectedThreads] = useState<string[]>([]);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [focus, setFocus] = useState("");
  const [format, setFormat] = useState<NotesRequest["format"]>("slides");
  const [mode, setMode] = useState<"demo" | "live" | null>(null);
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deck, setDeck] = useState<NoteDeck | null>(null);
  const [page, setPage] = useState(0);
  const [revealed, setRevealed] = useState<number[]>([]);
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(false);
  const [sidebar, setSidebar] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{
    type: "thread" | "deck" | "history";
    id?: string;
  } | null>(null);
  const [savedFingerprint, setSavedFingerprint] = useState("");
  const initialized = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const previewDialog = useRef<HTMLDialogElement>(null);
  const confirmDialog = useRef<HTMLDialogElement>(null);
  const generationBusy = useRef(false);
  const accessible = (id: string) => {
    const topic = getNoteTopic(id);
    if (!topic) return false;
    const reward = rewardForHref(topic.href);
    return !reward || (learningReady && rewardUnlocked(learning, reward.id));
  };
  const threads = library.threads.filter((t) => t.topicIds.every(accessible));
  const selected = threads.filter((t) => selectedThreads.includes(t.id));
  const topicIds = [
    ...new Set([
      ...selectedTopics.filter(accessible),
      ...selected.flatMap((t) => t.topicIds),
    ]),
  ];
  const chosenTopics = topicIds.map((id) => getNoteTopic(id)!).filter(Boolean);
  const example = getNoteTopic("artwork:the-great-wave")!;
  const coverTopic = deck
    ? getNoteTopic(deck.topicIds[0])!
    : chosenTopics[0] || example;
  const totalPages = deck ? deck.slides.length + 2 : 1;
  const currentSlide = deck?.slides[page - 1];
  const isSaved = !!deck && savedFingerprint === JSON.stringify(deck);

  useEffect(() => {
    const abort = new AbortController();
    fetch("/api/notes", { signal: abort.signal, cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (data.mode === "demo" || data.mode === "live") setMode(data.mode);
      })
      .catch(() => {});
    return () => {
      abort.abort();
      controller.current?.abort();
    };
  }, []);
  useEffect(() => {
    if (!ready || !learningReady || initialized.current) return;
    initialized.current = true;
    if (initialThread) {
      const thread = threads.find((t) => t.id === initialThread);
      if (thread) setSelectedThreads([thread.id]);
      else if (getNoteTopic(initialThread) && accessible(initialThread)) {
        setSelectedTopics([initialThread]);
        setSection("topics");
        setStatus(
          "No saved conversation yet. You can still create notes from this topic.",
        );
      } else
        setStatus(
          "That conversation is not saved on this device. Choose another source.",
        );
    } else if (initialTopic && accessible(initialTopic)) {
      setSelectedTopics([initialTopic]);
      setSection("topics");
    } else if (threads.length) setSelectedThreads([threads[0].id]);
    else setSection("topics");
  }, [ready, learningReady, initialThread, initialTopic, threads]);
  useEffect(() => {
    if (preview && !previewDialog.current?.open)
      previewDialog.current?.showModal();
    else if (!preview && previewDialog.current?.open)
      previewDialog.current.close();
  }, [preview]);
  useEffect(() => {
    if (confirmDelete && !confirmDialog.current?.open)
      confirmDialog.current?.showModal();
    else if (!confirmDelete && confirmDialog.current?.open)
      confirmDialog.current.close();
  }, [confirmDelete]);
  function clearMessages() {
    setStatus("");
    setError("");
  }
  function toggleThread(id: string) {
    clearMessages();
    if (selectedThreads.includes(id)) {
      setSelectedThreads((s) => s.filter((v) => v !== id));
      return;
    }
    const item = threads.find((t) => t.id === id)!;
    const union = new Set([...topicIds, ...item.topicIds]);
    if (selectedThreads.length >= 3 || union.size > 4) {
      setError(
        "Choose up to three conversations covering no more than four topics.",
      );
      return;
    }
    setSelectedThreads((s) => [...s, id]);
  }
  function toggleTopic(id: string) {
    clearMessages();
    if (selectedTopics.includes(id)) {
      setSelectedTopics((s) => s.filter((v) => v !== id));
      return;
    }
    if (topicIds.length >= 4 && !topicIds.includes(id)) {
      setError("Choose up to four topics for one set of notes.");
      return;
    }
    setSelectedTopics((s) => [...s, id]);
  }
  function goToPage(next: number) {
    setPage(Math.max(0, Math.min(next, totalPages - 1)));
    setRevealed([]);
    setEditing(false);
  }
  async function generate() {
    if (generationBusy.current || !topicIds.length) return;
    if (
      deck &&
      !isSaved &&
      !window.confirm(
        "Replace the current draft? Save or download it first if you want to keep it.",
      )
    )
      return;
    generationBusy.current = true;
    setBusy(true);
    clearMessages();
    controller.current = new AbortController();
    try {
      const response = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.current.signal,
        body: JSON.stringify({
          topicIds,
          conversations: selected.map(({ title, topicIds, messages }) => ({
            title,
            topicIds,
            messages,
          })),
          focus,
          format,
        }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "The notes could not be generated.");
      const content = noteContentSchema.parse(result.content);
      const next = noteDeckSchema.parse({
        ...content,
        id: crypto.randomUUID(),
        topicIds,
        sources: result.sources,
        mode: result.mode,
        format,
        focus,
        conversationTitles: selected.map((t) => t.title),
        createdAt: Date.now(),
        edited: false,
      });
      setDeck(next);
      setPage(0);
      setRevealed([]);
      setEditing(false);
      setSavedFingerprint("");
      setStatus(
        result.mode === "live"
          ? "Your AI notes are ready. Review, edit and save them."
          : "Prepared notes are ready. Custom focus and conversation summaries need live AI.",
      );
    } catch (cause) {
      if (!(cause instanceof Error && cause.name === "AbortError"))
        setError(
          cause instanceof Error && !cause.message.startsWith("[")
            ? cause.message
            : "The notes arrived in an unreadable format. Please try again.",
        );
    } finally {
      setBusy(false);
      generationBusy.current = false;
    }
  }
  function save() {
    if (!deck) return;
    if (!noteDeckSchema.safeParse(deck).success) {
      setError("Keep a title and some text in every point before saving.");
      return;
    }
    if (notes.saveDeck(deck)) {
      setSavedFingerprint(JSON.stringify(deck));
      setStatus(
        storageAvailable
          ? "Saved to your notes library on this device."
          : "Kept for this visit only. Download your notes to keep a copy.",
      );
      setError("");
    } else
      setError(
        "Your library holds 20 sets. Download or remove an older set before saving this one.",
      );
  }
  async function exportDeck(print = false) {
    if (!deck || exporting) return;
    if (!noteDeckSchema.safeParse(deck).success) {
      setError("Keep a title and some text in every point before exporting.");
      return;
    }
    const printable = print ? window.open("", "_blank") : null;
    if (print && !printable) {
      setError("Allow a new tab for print, or download the slides instead.");
      return;
    }
    setExporting(true);
    clearMessages();
    try {
      const html = notesHtml(deck, await exportImage(deck.topicIds[0]));
      if (printable) {
        printable.opener = null;
        printable.document.open();
        printable.document.write(html);
        printable.document.close();
        await Promise.all(
          Array.from(printable.document.images).map((img) =>
            img.decode().catch(() => {}),
          ),
        );
        printable.focus();
        printable.print();
        setStatus(
          "Use your browser’s print dialog to save as PDF. Choose landscape for slides.",
        );
      } else {
        downloadFile(html, `${noteFilename(deck.title)}.html`);
        setStatus(
          "Downloaded a portable HTML slide deck. Open it in any browser, even offline.",
        );
      }
    } catch {
      printable?.close();
      setError("The export could not finish. Please try again.");
    } finally {
      setExporting(false);
    }
  }
  function editField(field: "title" | "subtitle", value: string) {
    if (deck) setDeck({ ...deck, [field]: value, edited: true });
  }
  function editBlock(index: number, field: "label" | "text", value: string) {
    if (!deck || !currentSlide) return;
    setDeck({
      ...deck,
      edited: true,
      slides: deck.slides.map((s, i) =>
        i !== page - 1
          ? s
          : {
              ...s,
              blocks: s.blocks.map((b, j) =>
                j === index ? { ...b, [field]: value } : b,
              ),
            },
      ),
    });
  }
  function openSaved(item: NoteDeck) {
    if (
      deck &&
      !isSaved &&
      !window.confirm("Open saved notes and replace the current draft?")
    )
      return;
    setDeck(item);
    setSelectedTopics(item.topicIds.filter(accessible));
    setSelectedThreads([]);
    setFocus(item.focus);
    setFormat(item.format);
    setPage(0);
    setRevealed([]);
    setEditing(false);
    setSavedFingerprint(JSON.stringify(item));
    setSidebar(false);
    clearMessages();
  }
  const matches = (value: string) =>
    value.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase());
  const categories = [
    "Assistant",
    "People",
    "Artwork",
    "Events",
    "Discussion",
  ] as const;
  const slideView = (full = false) => (
    <div
      className={`ns-paper ns-paper--${page === 0 ? "cover" : page === totalPages - 1 ? "sources" : currentSlide?.layout || "cover"} ns-tone-${page % 4} ${full ? "ns-paper--full" : ""}`}
    >
      <div className="ns-paper__top">
        <span>
          {deck
            ? "Educated? / Learning notes"
            : chosenTopics.length
              ? "YOUR SELECTED TOPIC"
              : "EXAMPLE / THE GREAT WAVE"}
        </span>
        <span>{String(page + 1).padStart(2, "0")}</span>
      </div>
      {page === 0 ? (
        <div className="ns-cover">
          <div className="ns-cover__copy">
            <span className="ns-eyebrow">
              {deck
                ? deck.mode === "live"
                  ? "AI NOTES"
                  : "PREPARED NOTES"
                : "A LITTLE LESS TO FORGET"}
            </span>
            {editing && deck ? (
              <input
                aria-label="Notes title"
                value={deck.title}
                maxLength={100}
                onChange={(e) => editField("title", e.target.value)}
              />
            ) : (
              <h2>{deck?.title || coverTopic.title}</h2>
            )}
            {editing && deck ? (
              <textarea
                aria-label="Notes subtitle"
                value={deck.subtitle}
                maxLength={180}
                onChange={(e) => editField("subtitle", e.target.value)}
              />
            ) : (
              <p>{deck?.subtitle || coverTopic.subtitle}</p>
            )}
            <div className="ns-swatch" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </div>
            <small>
              {deck
                ? `${totalPages} pages to revisit${deck.edited ? " · Edited by you" : ""}`
                : "Your questions. The key ideas. Room to remember."}
            </small>
          </div>
          <div
            className={`ns-cover__image ${coverTopic.personId ? "is-person" : ""}`}
          >
            <TopicPicture topic={coverTopic} />
          </div>
        </div>
      ) : page === totalPages - 1 && deck ? (
        <div className="ns-source-page">
          <h2>Sources & context</h2>
          <div>
            {deck.sources.map((source, i) => (
              <a
                key={source.id}
                href={source.href}
                target="_blank"
                rel="noreferrer"
              >
                <span>{String(i + 1).padStart(2, "0")}</span>
                {source.label}
                <span aria-hidden="true">↗</span>
              </a>
            ))}
          </div>
          <p>
            Avatars are simulations. Event guides are fictional composites.
            Dialogue is not eyewitness evidence. Artwork meanings may be
            interpretations.
          </p>
          {!!deck.conversationTitles.length && (
            <p>From: {deck.conversationTitles.join(" · ")}</p>
          )}
        </div>
      ) : currentSlide ? (
        <div className="ns-slide-content">
          {editing ? (
            <input
              aria-label="Slide title"
              value={currentSlide.title}
              maxLength={85}
              onChange={(e) =>
                setDeck({
                  ...deck!,
                  edited: true,
                  slides: deck!.slides.map((s, i) =>
                    i === page - 1 ? { ...s, title: e.target.value } : s,
                  ),
                })
              }
            />
          ) : (
            <h2>{currentSlide.title}</h2>
          )}
          <div className="ns-slide-blocks">
            {currentSlide.blocks.map((block, i) => (
              <article key={i}>
                <span className="ns-block-number" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  {editing ? (
                    <>
                      <input
                        aria-label={`Point ${i + 1} heading`}
                        value={block.label}
                        maxLength={75}
                        onChange={(e) => editBlock(i, "label", e.target.value)}
                      />
                      <textarea
                        aria-label={`Point ${i + 1} text`}
                        value={block.text}
                        maxLength={380}
                        rows={4}
                        onChange={(e) => editBlock(i, "text", e.target.value)}
                      />
                    </>
                  ) : (
                    <>
                      <h3>{block.label}</h3>
                      {currentSlide.layout === "recall" &&
                      !revealed.includes(i) ? (
                        <button
                          className="ns-reveal"
                          onClick={() => setRevealed((r) => [...r, i])}
                        >
                          Reveal answer <span>+</span>
                        </button>
                      ) : (
                        <p>{block.text}</p>
                      )}
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
          {currentSlide.layout === "conversation" && (
            <small>
              Discussion notes are interpretations, not genuine historical
              quotations.
            </small>
          )}
          <div className="ns-slide-citations">
            {currentSlide.sourceIds.map((id) => {
              const source = deck!.sources.find((s) => s.id === id);
              return source ? (
                <a key={id} href={source.href} target="_blank" rel="noreferrer">
                  {source.label} ↗
                </a>
              ) : null;
            })}
          </div>
        </div>
      ) : null}
    </div>
  );

  return (
    <main className="ns-shell">
      <WorldNav inline current="notes" />
      <div className="ns-topline">
        <div>
          <Link href="/field-notes" aria-current="page">
            Notes studio
          </Link>
          <Link href="/field-notes/notebook">My notebook</Link>
        </div>
        <span>
          <i />
          Saved on this device
        </span>
      </div>
      <div className="ns-layout">
        <button
          className="ns-sidebar-toggle"
          aria-expanded={sidebar}
          onClick={() => setSidebar(!sidebar)}
        >
          ☰ {sidebar ? "Close sources" : "History & saved notes"}
        </button>
        <aside
          className={`ns-sidebar ${sidebar ? "is-open" : ""}`}
          aria-label="Notes sources and library"
        >
          <div className="ns-sidebar__title">
            <span className="ns-mini-book" aria-hidden="true">
              ▤
            </span>
            <strong>Your learning shelf</strong>
          </div>
          <div className="ns-sidebar__tabs" aria-label="Browse notes sources">
            {(
              [
                ["history", "History"],
                ["topics", "Topics"],
                ["saved", "Saved"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                aria-pressed={section === id}
                onClick={() => {
                  setSection(id);
                  setSearch("");
                }}
              >
                {label}
                {id === "saved" && <span>{library.decks.length}</span>}
              </button>
            ))}
          </div>
          <label className="ns-search">
            <span aria-hidden="true">⌕</span>
            <input
              placeholder={
                section === "saved"
                  ? "Find saved notes…"
                  : "Find a conversation or topic…"
              }
              aria-label="Search learning sources"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <div className="ns-sidebar__list">
            {!ready ? (
              <p>Opening your shelf…</p>
            ) : section === "saved" ? (
              <>
                {!library.decks.length && (
                  <div className="ns-empty">
                    <span aria-hidden="true">▤</span>
                    <h3>A little library, soon.</h3>
                    <p>Save your first set of notes and it will live here.</p>
                  </div>
                )}
                {library.decks
                  .filter((d) => matches(d.title))
                  .map((item) => (
                    <div className="ns-saved-row" key={item.id}>
                      <button onClick={() => openSaved(item)}>
                        <span
                          className={`ns-note-chip ns-tone-${item.slides.length % 4}`}
                          aria-hidden="true"
                        >
                          ▤
                        </span>
                        <span>
                          <strong>{item.title}</strong>
                          <small>
                            {item.slides.length + 2} pages ·{" "}
                            {new Date(item.createdAt).toLocaleDateString(
                              undefined,
                              { day: "numeric", month: "short" },
                            )}
                          </small>
                        </span>
                      </button>
                      <button
                        aria-label={`Delete saved notes ${item.title}`}
                        onClick={() =>
                          setConfirmDelete({ type: "deck", id: item.id })
                        }
                      >
                        ×
                      </button>
                    </div>
                  ))}
              </>
            ) : section === "history" ? (
              <>
                {!threads.length && (
                  <div className="ns-empty">
                    <span aria-hidden="true">“ ”</span>
                    <h3>It starts with a question.</h3>
                    <p>
                      Talk with a person, gallery guide or event guide. New
                      conversations appear here.
                    </p>
                    <Link href="/people">Meet someone ↗</Link>
                    <button onClick={() => setSection("topics")}>
                      Or choose a topic
                    </button>
                  </div>
                )}
                {categories.map((category) => {
                  const items = threads.filter(
                    (t) => t.category === category && matches(t.title),
                  );
                  return items.length ? (
                    <section key={category}>
                      <h3 className="ns-list-heading">{category}</h3>
                      {items.map((thread) => (
                        <div className="ns-thread-row" key={thread.id}>
                          <label
                            className={
                              selectedThreads.includes(thread.id)
                                ? "is-selected"
                                : ""
                            }
                          >
                            <input
                              type="checkbox"
                              checked={selectedThreads.includes(thread.id)}
                              onChange={() => toggleThread(thread.id)}
                            />
                            <span className="ns-topic-thumb">
                              <TopicPicture
                                topic={getNoteTopic(thread.topicIds[0])!}
                              />
                            </span>
                            <span>
                              <strong>{thread.title}</strong>
                              <small>
                                {thread.messages.length} messages ·{" "}
                                {new Date(thread.updatedAt).toLocaleDateString(
                                  undefined,
                                  { day: "numeric", month: "short" },
                                )}
                              </small>
                            </span>
                          </label>
                          <button
                            aria-label={`Forget conversation ${thread.title}`}
                            onClick={() =>
                              setConfirmDelete({
                                type: "thread",
                                id: thread.id,
                              })
                            }
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </section>
                  ) : null;
                })}
              </>
            ) : (
              <>
                {categories
                  .filter((c) => c !== "Discussion")
                  .map((category) => {
                    const topics = noteTopics.filter(
                      (t) =>
                        t.category === category &&
                        matches(t.title) &&
                        accessible(t.id),
                    );
                    return topics.length ? (
                      <section key={category}>
                        <h3 className="ns-list-heading">{category}</h3>
                        {topics.map((topic) => (
                          <label
                            className={`ns-topic-row ${selectedTopics.includes(topic.id) ? "is-selected" : ""}`}
                            key={topic.id}
                          >
                            <input
                              type="checkbox"
                              checked={selectedTopics.includes(topic.id)}
                              onChange={() => toggleTopic(topic.id)}
                            />
                            <span className="ns-topic-thumb">
                              <TopicPicture topic={topic} />
                            </span>
                            <span>
                              <strong>{topic.title}</strong>
                              <small>{topic.subtitle}</small>
                            </span>
                          </label>
                        ))}
                      </section>
                    ) : null;
                  })}
                <p className="ns-muted">
                  Bonus topics appear here once unlocked in your collection.
                </p>
              </>
            )}
            {search &&
              !(section === "saved"
                ? library.decks.some((d) => matches(d.title))
                : section === "history"
                  ? threads.some((t) => matches(t.title))
                  : noteTopics.some(
                      (t) => accessible(t.id) && matches(t.title),
                    )) && (
                <p className="ns-muted">
                  Nothing matches “{search}”. Try another name.
                </p>
              )}
          </div>
          <footer className="ns-sidebar__privacy">
            <label>
              <input
                type="checkbox"
                checked={library.remember}
                onChange={(e) => notes.setRemember(e.target.checked)}
              />
              <span>Remember new conversations</span>
            </label>
            <small>
              Latest 30 chats, on this browser only. Avoid private or sensitive
              details.
            </small>
            {library.threads.length > 0 && (
              <button onClick={() => setConfirmDelete({ type: "history" })}>
                Clear saved chat history
              </button>
            )}
          </footer>
        </aside>
        <section className="ns-main" aria-labelledby="ns-heading">
          <header className="ns-heading">
            <div>
              <p className="ns-eyebrow">FIELD NOTES / YOUR REVISION SPACE</p>
              <h1 id="ns-heading">
                Learning, worth keeping<span>.</span>
              </h1>
              <p>
                Turn a good conversation into something you can come back to.
              </p>
            </div>
            <span className={`ns-mode ${mode === "live" ? "is-live" : ""}`}>
              <i />
              {mode === "live"
                ? "AI connected"
                : mode === "demo"
                  ? "Prepared preview"
                  : "Checking AI…"}
            </span>
          </header>
          {!storageAvailable && (
            <p className="ns-warning" role="status">
              Browser storage is unavailable. Your work is temporary. Download
              your notes before leaving.
            </p>
          )}
          <div className="ns-feedback" aria-live="polite">
            <p role="status">
              {busy
                ? "Gathering the key ideas and laying out your notes…"
                : status}
            </p>
            {error && <p role="alert">{error}</p>}
          </div>
          <div className="ns-workspace">
            <div className="ns-viewer">
              <div className="ns-viewer__bar">
                <span>
                  {deck
                    ? `${deck.format === "slides" ? "Slide deck" : "Revision notes"}${deck.edited ? " · Edited" : ""}`
                    : "A preview of what you can make"}
                </span>
                <div>
                  {deck && (
                    <>
                      <button
                        disabled={busy}
                        aria-pressed={editing}
                        onClick={() => setEditing(!editing)}
                      >
                        {editing ? "Done editing" : "Edit"}
                      </button>
                      <button
                        onClick={() => setPreview(true)}
                        aria-label="Present notes full screen"
                      >
                        ⛶ <span>Present</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
              <div
                className={
                  busy ? "ns-paper-wrap is-generating" : "ns-paper-wrap"
                }
                aria-busy={busy}
              >
                {slideView()}
                {busy && (
                  <div className="ns-generating">
                    <div>
                      <i />
                      <i />
                      <i />
                      <i />
                    </div>
                    <strong>Making room for the important bits…</strong>
                    <button onClick={() => controller.current?.abort()}>
                      Cancel generation
                    </button>
                  </div>
                )}
              </div>
              {deck ? (
                <>
                  <div className="ns-pagination">
                    <button
                      aria-label="Previous notes page"
                      disabled={page === 0}
                      onClick={() => goToPage(page - 1)}
                    >
                      ←
                    </button>
                    <span aria-live="polite">
                      {String(page + 1).padStart(2, "0")} <i>/</i>{" "}
                      {String(totalPages).padStart(2, "0")}
                    </span>
                    <button
                      aria-label="Next notes page"
                      disabled={page === totalPages - 1}
                      onClick={() => goToPage(page + 1)}
                    >
                      →
                    </button>
                  </div>
                  <div
                    className="ns-thumbnails"
                    aria-label="Choose a notes page"
                  >
                    {[
                      "Cover",
                      ...deck.slides.map((s) => s.title),
                      "Sources",
                    ].map((title, i) => (
                      <button
                        key={i}
                        aria-current={page === i ? "page" : undefined}
                        onClick={() => goToPage(i)}
                      >
                        <span className={`ns-tone-${i % 4}`}>
                          {String(i + 1).padStart(2, "0")}
                          <i />
                          <i />
                        </span>
                        <small>{title}</small>
                      </button>
                    ))}
                  </div>
                  <div className="ns-deck-actions">
                    <NotesRevision key={deck.id} deck={deck} />
                    <button
                      className="ns-button ns-button--dark"
                      onClick={save}
                      disabled={
                        isSaved ||
                        (editing &&
                          (!deck.title.trim() || !deck.subtitle.trim()))
                      }
                    >
                      {isSaved ? "Saved ✓" : "Save notes"}
                    </button>
                    <button
                      className="ns-button"
                      disabled={exporting}
                      onClick={() => exportDeck()}
                    >
                      ↓ Download slides <small>HTML</small>
                    </button>
                    <button
                      className="ns-button ns-button--quiet"
                      disabled={exporting}
                      onClick={() => exportDeck(true)}
                    >
                      Print / PDF ↗
                    </button>
                  </div>
                  <p className="ns-disclosure">
                    {deck.mode === "live"
                      ? "AI-generated draft. Review important claims against the sources."
                      : "Prepared topic notes. Conversation questions are copied, not AI-summarised. Custom instructions require live AI."}
                    {deck.edited &&
                      " Your edits are not automatically fact-checked."}
                  </p>
                </>
              ) : (
                <div className="ns-example-caption">
                  <span className="ns-colour-dots" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                  <p>Short slides. Key ideas. A memory check.</p>
                  {!topicIds.length && (
                    <button
                      onClick={() => {
                        setSelectedTopics([example.id]);
                        setSection("topics");
                      }}
                    >
                      Try The Great Wave ↗
                    </button>
                  )}
                </div>
              )}
              {deck?.format === "revision" && (
                <section className="ns-revision">
                  <h2>All your notes, together</h2>
                  {deck.slides.map((slide, i) => (
                    <article key={i}>
                      <h3>{slide.title}</h3>
                      {slide.blocks.map((block, j) => (
                        <div key={j}>
                          <h4>{block.label}</h4>
                          <p>{block.text}</p>
                        </div>
                      ))}
                    </article>
                  ))}
                </section>
              )}
            </div>
            <section
              className="ns-compose"
              aria-label="Generate learning notes"
            >
              <div className="ns-compose__step">
                <span>01</span>
                <h2>Pick what stays</h2>
              </div>
              <p>
                {selected.length
                  ? `${selected.length} conversation${selected.length > 1 ? "s" : ""}`
                  : "Choose a conversation or topic"}
                {topicIds.length > 0 &&
                  ` · ${topicIds.length} topic${topicIds.length > 1 ? "s" : ""}`}
              </p>
              <div className="ns-selected">
                {chosenTopics.map((topic) => (
                  <span key={topic.id}>
                    {topic.title}
                    {selectedTopics.includes(topic.id) && (
                      <button
                        aria-label={`Remove topic ${topic.title}`}
                        onClick={() => toggleTopic(topic.id)}
                      >
                        ×
                      </button>
                    )}
                  </span>
                ))}
              </div>
              <button
                className="ns-source-preview"
                disabled={!selected.length}
                onClick={() =>
                  document
                    .getElementById("ns-transcript")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" })
                }
              >
                Review selected messages <span>↙</span>
              </button>
              <div className="ns-compose__step">
                <span>02</span>
                <h2>Make it yours</h2>
              </div>
              <label className="ns-focus-label" htmlFor="notes-focus">
                What would you like to remember?
              </label>
              <textarea
                id="notes-focus"
                placeholder="e.g. Explain the main ideas simply, then help me compare the different viewpoints…"
                value={focus}
                onChange={(e) => setFocus(e.target.value)}
                maxLength={600}
                rows={4}
              />
              <small>{focus.length}/600</small>
              <div className="ns-focus-suggestions">
                {["Key ideas", "Compare perspectives", "Exam revision"].map(
                  (value) => (
                    <button key={value} onClick={() => setFocus(value)}>
                      {value} +
                    </button>
                  ),
                )}
              </div>
              <fieldset className="ns-format">
                <legend>Choose your format</legend>
                <label className={format === "slides" ? "is-active" : ""}>
                  <input
                    type="radio"
                    name="note-format"
                    value="slides"
                    checked={format === "slides"}
                    onChange={() => setFormat("slides")}
                  />
                  <span aria-hidden="true">▤</span>
                  <strong>Visual slides</strong>
                  <small>One idea at a time</small>
                </label>
                <label className={format === "revision" ? "is-active" : ""}>
                  <input
                    type="radio"
                    name="note-format"
                    value="revision"
                    checked={format === "revision"}
                    onChange={() => setFormat("revision")}
                  />
                  <span aria-hidden="true">≡</span>
                  <strong>Revision sheet</strong>
                  <small>Everything together</small>
                </label>
              </fieldset>
              <button
                className="ns-generate"
                onClick={generate}
                disabled={!ready || !topicIds.length || busy}
              >
                {busy
                  ? "Creating your notes…"
                  : deck
                    ? "Generate a new draft"
                    : "Generate notes"}
                <span aria-hidden="true">↗</span>
              </button>
              <p className="ns-privacy-copy">
                {mode === "live"
                  ? "Only your selected messages and focus are sent to OpenAI when you generate. Review them first. Notes stay in this browser unless downloaded."
                  : "Preview uses prepared topic records, without an AI call. Connect the existing server-side OpenAI key for conversation-based summaries and custom focus."}
              </p>
            </section>
          </div>
          {!!selected.length && (
            <section id="ns-transcript" className="ns-transcripts">
              <header>
                <h2>The conversations you’re including</h2>
                <span>Only these will be sent</span>
              </header>
              {selected.map((thread) => (
                <details key={thread.id}>
                  <summary>
                    {thread.title}
                    <span>{thread.messages.length} messages</span>
                  </summary>
                  <div className="ns-transcript-lines">
                    {thread.messages.map((message, i) => (
                      <article
                        key={i}
                        className={message.role === "user" ? "is-user" : ""}
                      >
                        <strong>{message.speaker}</strong>
                        <p>{message.content}</p>
                      </article>
                    ))}
                  </div>
                  <button onClick={() => toggleThread(thread.id)}>
                    Exclude this conversation
                  </button>
                </details>
              ))}
            </section>
          )}
        </section>
      </div>
      <dialog
        ref={previewDialog}
        className="ns-present"
        aria-label="Present learning notes"
        onClose={() => setPreview(false)}
        onCancel={() => setPreview(false)}
      >
        <div>
          <header>
            <span>{deck?.title}</span>
            <button
              onClick={() => setPreview(false)}
              aria-label="Close notes presentation"
            >
              ×
            </button>
          </header>
          {slideView(true)}
          <footer>
            <button disabled={page === 0} onClick={() => goToPage(page - 1)}>
              ← Previous
            </button>
            <span>
              {page + 1} / {totalPages}
            </span>
            <button
              disabled={page === totalPages - 1}
              onClick={() => goToPage(page + 1)}
            >
              Next →
            </button>
          </footer>
        </div>
      </dialog>
      <dialog
        ref={confirmDialog}
        className="ns-confirm"
        aria-labelledby="ns-confirm-title"
        onCancel={() => setConfirmDelete(null)}
        onClose={() => setConfirmDelete(null)}
      >
        <div>
          <h2 id="ns-confirm-title">
            {confirmDelete?.type === "history"
              ? "Clear saved chat history?"
              : confirmDelete?.type === "deck"
                ? "Delete these saved notes?"
                : "Forget this conversation?"}
          </h2>
          <p>
            {confirmDelete?.type === "history"
              ? "This removes the studio’s conversation copies and pauses new history. Your saved notes and current chat sessions stay unchanged."
              : "This only removes the studio’s saved copy on this browser. It cannot be undone. Current chat sessions stay unchanged."}
          </p>
          <div>
            <button
              className="ns-button"
              onClick={() => setConfirmDelete(null)}
            >
              Keep it
            </button>
            <button
              className="ns-button ns-button--dark"
              onClick={() => {
                if (confirmDelete?.type === "history") {
                  notes.clearHistory();
                  setSelectedThreads([]);
                }
                if (confirmDelete?.type === "thread" && confirmDelete.id) {
                  notes.forgetThread(confirmDelete.id);
                  setSelectedThreads((s) =>
                    s.filter((id) => id !== confirmDelete.id),
                  );
                }
                if (confirmDelete?.type === "deck" && confirmDelete.id) {
                  notes.deleteDeck(confirmDelete.id);
                  if (deck?.id === confirmDelete.id) setSavedFingerprint("");
                }
                setConfirmDelete(null);
                setStatus("Removed the saved copy from this device.");
              }}
            >
              Remove
            </button>
          </div>
        </div>
      </dialog>
    </main>
  );
}
