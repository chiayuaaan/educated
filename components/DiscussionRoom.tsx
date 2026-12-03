"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  getDiscussionParticipant,
  type ParticipantId,
} from "@/content/discussion";
import {
  discussionConfigKey,
  discussionConfigSchema,
  discussionHistoryKey,
  discussionHistorySchema,
  discussionReplySchema,
  localScopeIssue,
  type DiscussionConfig,
} from "@/lib/discussion";
import { DiscussionPortrait } from "./DiscussionPortrait";
import { DiscussionTableScene, type TableLine } from "./DiscussionTableScene";
import { GroupDiscussionPicker } from "./GroupDiscussionPicker";
import { WorldNav } from "./WorldNav";
import { RewardGate } from "./RewardGate";
import { useLearning } from "./LearningProvider";
import { rewardUnlocked } from "@/lib/learning";
import { useNotesJournal } from "./NotesProvider";
import { MakeNotesLink } from "./MakeNotesLink";
import { useRecommendationVisits } from "./RecommendationsProvider";
import { DiscussionComparison } from "./DiscussionComparison";
import { AnswerEvidence } from "./AnswerEvidence";
import { VoiceInput } from "./VoiceControls";

export function DiscussionRoom({ roomId }: { roomId: string | null }) {
  const { state: learningState, ready: learningReady } = useLearning();
  const [config, setConfig] = useState<DiscussionConfig | null>(null);
  const [ready, setReady] = useState(false);
  useRecommendationVisits(
    config?.members.map((id) => `person:${id}`) ?? [],
    ready && !!config,
  );
  const [lines, setLines] = useState<TableLine[]>([]);
  const [bubble, setBubble] = useState<TableLine | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [dictating, setDictating] = useState(false);
  const [voicePlaying, setVoicePlaying] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"demo" | "live" | null>(null);
  const [follow, setFollow] = useState(true);
  const [focus, setFocus] = useState<{
    id: ParticipantId;
    nonce: number;
    force?: boolean;
  } | null>(null);
  const [journal, setJournal] = useState(false);
  const [picker, setPicker] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const requestBusy = useRef(false);
  const seeded = useRef(false);
  const savedLines = useRef<TableLine[]>([]);
  const journalEnd = useRef<HTMLDivElement>(null);
  const transcript = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const bubbleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const archiveForNotes = useNotesJournal(
    {
      id: `discussion:${roomId || "new"}`,
      title: config?.topic.slice(0, 100) || "Group discussion",
      category: "Discussion",
      topicIds: config?.members.map((id) => `person:${id}`) || [],
      messages: lines.slice(-40).map((line) => ({
        role: line.speaker === "user" ? "user" : "assistant",
        content: line.content,
        speaker:
          line.speaker === "user"
            ? "You"
            : `${getDiscussionParticipant(line.speaker)?.shortName || "Guest"} (simulation)`,
      })),
    },
    ready && !!config,
  );
  useEffect(() => {
    if (roomId) {
      try {
        const parsed = discussionConfigSchema.safeParse(
          JSON.parse(
            sessionStorage.getItem(discussionConfigKey(roomId)) ?? "null",
          ),
        );
        if (parsed.success) {
          setConfig(parsed.data);
          const raw: unknown = JSON.parse(
            sessionStorage.getItem(discussionHistoryKey(roomId)) ?? "[]",
          );
          if (Array.isArray(raw)) {
            const recent = raw
              .slice(-60)
              .filter(
                (item) =>
                  item &&
                  typeof item.id === "string" &&
                  (item.speaker === "user" ||
                    parsed.data.members.includes(item.speaker)) &&
                  typeof item.content === "string" &&
                  item.content.length <= 1200 &&
                  [undefined, "live", "demo"].includes(item.mode),
              )
              .map((item) => ({
                id: item.id.slice(0, 80),
                speaker: item.speaker,
                content: item.content,
                mode: item.mode,
                sourceIds: Array.isArray(item.sourceIds)
                  ? item.sourceIds
                      .filter(
                        (id: unknown) =>
                          typeof id === "string" &&
                          parsed.data.members.includes(id as ParticipantId),
                      )
                      .slice(0, 2)
                  : [],
              })) as TableLine[];
            if (
              discussionHistorySchema.safeParse(
                recent
                  .slice(-16)
                  .map(({ speaker, content }) => ({ speaker, content })),
              ).success
            ) {
              savedLines.current = recent;
              setLines(recent);
              const lastGuest = [...recent]
                .reverse()
                .find((line) => line.speaker !== "user");
              if (lastGuest && lastGuest.speaker !== "user")
                setFocus({
                  id: lastGuest.speaker,
                  nonce: Date.now(),
                  force: true,
                });
            }
          }
        }
      } catch {
        /* A closed or damaged local session offers a new table. */
      }
    }
    setReady(true);
    fetch("/api/discussion")
      .then((response) => response.json())
      .then((data) => {
        if (data.mode === "demo" || data.mode === "live") setMode(data.mode);
      })
      .catch(() => {});
    return () => {
      controller.current?.abort();
      clearTimeout(bubbleTimer.current);
    };
  }, [roomId]);
  function store(next: TableLine[]) {
    savedLines.current = next;
    setLines(next);
    if (roomId)
      try {
        sessionStorage.setItem(
          discussionHistoryKey(roomId),
          JSON.stringify(next.slice(-60)),
        );
      } catch {
        /* Conversation continues without persistence. */
      }
  }
  function showLine(line: TableLine, force = false) {
    clearTimeout(bubbleTimer.current);
    setBubble(line);
    if (line.speaker !== "user")
      setFocus({ id: line.speaker, nonce: Date.now(), force });
  }
  useEffect(() => {
    clearTimeout(bubbleTimer.current);
    if (!bubble || voicePlaying) return;
    bubbleTimer.current = setTimeout(
      () => setBubble(null),
      Math.max(15000, Math.min(30000, bubble.content.length * 65)),
    );
    return () => clearTimeout(bubbleTimer.current);
  }, [bubble, voicePlaying]);
  async function invite(thought = "") {
    if (!config || requestBusy.current || dictating) return;
    if (
      !learningReady ||
      (config.members.includes("isaac-newton") &&
        !rewardUnlocked(learningState, "newton-study"))
    )
      return;
    const issue = localScopeIssue(thought);
    if (issue) {
      setError(issue);
      return;
    }
    requestBusy.current = true;
    setBusy(true);
    setError("");
    setBubble(null);
    clearTimeout(bubbleTimer.current);
    const abort = new AbortController();
    controller.current = abort;
    const timeout = setTimeout(() => abort.abort("timeout"), 120_000);
    const prior = savedLines.current;
    try {
      const response = await fetch("/api/discussion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: abort.signal,
        body: JSON.stringify({
          ...config,
          action: "reply",
          message: thought,
          history: prior
            .slice(-16)
            .map(({ speaker, content }) => ({ speaker, content })),
        }),
      });
      const data = await response.json();
      if (abort.signal.aborted) return;
      if (!response.ok)
        throw new Error(
          data.error || "The table couldn’t answer. Please try again.",
        );
      const parsed = discussionReplySchema.safeParse({
        allowed: data.allowed,
        reply: data.reply,
        emotion: data.emotion,
        sourceIds: data.sourceIds,
      });
      if (
        !parsed.success ||
        !parsed.data.allowed ||
        !config.members.includes(data.speaker) ||
        !["demo", "live"].includes(data.mode)
      )
        throw new Error("The reply could not be verified. Please try again.");
      const reply: TableLine = {
        id: crypto.randomUUID(),
        speaker: data.speaker,
        content: parsed.data.reply,
        emotion: parsed.data.emotion,
        sourceIds: parsed.data.sourceIds.filter((id) => id === data.speaker),
        mode: data.mode,
      };
      store([
        ...prior,
        ...(thought
          ? [
              {
                id: crypto.randomUUID(),
                speaker: "user" as const,
                content: thought,
              },
            ]
          : []),
        reply,
      ]);
      setMode(data.mode);
      if (thought) setMessage("");
      showLine(reply);
    } catch (reason) {
      if (abort.signal.reason === "timeout")
        setError(
          "The table took too long to answer. Please try again. Your thought is still here.",
        );
      else if (reason instanceof Error && reason.name !== "AbortError")
        setError(reason.message);
    } finally {
      clearTimeout(timeout);
      if (controller.current === abort) {
        requestBusy.current = false;
        setBusy(false);
      }
    }
  }
  useEffect(() => {
    if (
      !ready ||
      !config ||
      !learningReady ||
      seeded.current ||
      (config.members.includes("isaac-newton") &&
        !rewardUnlocked(learningState, "newton-study"))
    )
      return;
    const opening = setTimeout(() => {
      seeded.current = true;
      if (!savedLines.current.length) void invite();
    }, 0);
    return () => clearTimeout(opening);
    // One opening contribution per local session, not on every history change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, config, learningReady, learningState.purchases]);
  useEffect(() => {
    const node = transcript.current;
    if (journal) {
      node?.showModal();
      journalEnd.current?.scrollIntoView({ block: "end" });
    } else if (node?.open) node.close();
  }, [journal]);
  useEffect(() => {
    if (journal)
      journalEnd.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [lines, journal]);
  function cancel() {
    controller.current?.abort();
    requestBusy.current = false;
    setBusy(false);
    setError("Paused. Your thought is still here.");
  }

  if (!ready)
    return (
      <main className="discussion-room discussion-room--empty">
        <WorldNav current="people" />
        <p className="discussion-eyebrow">FINDING YOUR SEAT…</p>
      </main>
    );
  if (!config)
    return (
      <main className="discussion-room discussion-room--empty">
        <WorldNav current="people" />
        <Link className="discussion-back" href="/people">
          ← People
        </Link>
        <span className="discussion-eyebrow">A MEETING ACROSS TIME</span>
        <h1>
          Your table <em>is waiting.</em>
        </h1>
        <p>
          Choose 2–4 guests and a question to begin.
          <br />
          Tables are saved privately in this browser tab.
        </p>
        <button className="discussion-start" onClick={() => setPicker(true)}>
          Choose my guests <span>↗</span>
        </button>
        {picker && <GroupDiscussionPicker onClose={() => setPicker(false)} />}
      </main>
    );

  if (
    config.members.includes("isaac-newton") &&
    (!learningReady || !rewardUnlocked(learningState, "newton-study"))
  )
    return (
      <RewardGate id="newton-study">
        <span />
      </RewardGate>
    );
  return (
    <main className={`discussion-room ${journal ? "has-journal" : ""}`}>
      <WorldNav current="people" />
      <div className="discussion-room__nav discussion-room__nav--context">
        <Link href="/people" className="discussion-back">
          ← People
        </Link>
        <div>
          <button onClick={() => setPicker(true)}>
            Change table <span>↗</span>
          </button>
          <button
            onClick={() => setJournal(true)}
            aria-label="Open discussion history"
          >
            History <span>{lines.length}</span>
          </button>
        </div>
      </div>
      <section className="discussion-room__topic" aria-label="Discussion topic">
        <span className="discussion-eyebrow">
          ONE TABLE. DIFFERENT PERSPECTIVES.
        </span>
        <h1>{config.topic}</h1>
        <button
          className={`discussion-follow ${follow ? "is-on" : ""}`}
          aria-pressed={follow}
          onClick={() => setFollow((value) => !value)}
        >
          <i />
          {follow ? "Following the speaker" : "Looking freely"}
        </button>
      </section>
      <DiscussionTableScene
        members={config.members}
        focus={focus}
        follow={follow}
        onManualLook={() => setFollow(false)}
        line={bubble}
        thinking={busy}
        onDismiss={() => setBubble(null)}
        onVoiceChange={setVoicePlaying}
      />
      <div className="discussion-guests" aria-label="Look toward a guest">
        {config.members.map((id) => {
          const person = getDiscussionParticipant(id)!;
          return (
            <button
              key={id}
              title={
                person.contextOnly
                  ? `${person.name} · critical historical context`
                  : `Look toward ${person.name}`
              }
              aria-label={`Look toward ${person.name}`}
              className={bubble?.speaker === id ? "is-speaking" : ""}
              onClick={() => {
                setFocus({ id, nonce: Date.now(), force: true });
                const latest = [...savedLines.current]
                  .reverse()
                  .find((line) => line.speaker === id);
                if (latest) showLine(latest, true);
              }}
            >
              <DiscussionPortrait person={person} decorative />
              <span>
                {person.contextOnly ? "History context" : person.shortName}
              </span>
            </button>
          );
        })}
      </div>
      <div className="discussion-composer-wrap">
        <div className="discussion-composer__error" role="status">
          {error}
        </div>
        <form
          className="discussion-composer"
          onSubmit={(event) => {
            event.preventDefault();
            if (message.trim()) void invite(message.trim());
          }}
        >
          <span className="discussion-eyebrow">YOUR TURN</span>
          <textarea
            ref={input}
            rows={1}
            maxLength={600}
            aria-label="Your thought for the group"
            placeholder="Bring your thought to the table…"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                if (message.trim()) void invite(message.trim());
              }
            }}
          />
          {busy ? (
            <button
              type="button"
              className="discussion-send"
              aria-label="Stop waiting for a response"
              onClick={cancel}
            >
              ■
            </button>
          ) : (
            <button
              className="discussion-send"
              type="submit"
              aria-label="Share your thought"
              disabled={!message.trim() || dictating}
            >
              ↑
            </button>
          )}
        </form>
        <VoiceInput
          value={message}
          onChange={setMessage}
          contextKey={roomId ?? "group-new"}
          disabled={busy}
          onActiveChange={setDictating}
        />
        <div className="discussion-composer__foot">
          <span>
            <i className={mode === "live" ? "is-live" : ""} />
            {mode === "live"
              ? "AI interpretations"
              : mode === "demo"
                ? "Prepared interpretations"
                : "Checking connection"}{" "}
            · Imagined meeting, not real quotations
          </span>
          <button disabled={busy} onClick={() => void invite()}>
            Invite another voice <span>↗</span>
          </button>
          <DiscussionComparison
            config={config}
            history={lines.map(({ speaker, content }) => ({
              speaker,
              content,
            }))}
            busy={busy}
          />
        </div>
      </div>
      <dialog
        ref={transcript}
        className="discussion-journal"
        aria-labelledby="discussion-history-title"
        onClose={() => setJournal(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setJournal(false);
        }}
      >
        <div className="discussion-journal__shell">
          <header>
            <div>
              <span className="discussion-eyebrow">THE THREAD SO FAR</span>
              <h2 id="discussion-history-title">Around the table.</h2>
            </div>
            <button
              className="discussion-icon-button"
              onClick={() => setJournal(false)}
              aria-label="Close discussion history"
            >
              ×
            </button>
          </header>
          <MakeNotesLink
            threadId={`discussion:${roomId || "new"}`}
            onPrepare={archiveForNotes}
          />
          <div className="discussion-journal__scroll">
            {!lines.length && (
              <p className="discussion-journal__empty">
                The first perspective is on its way.
              </p>
            )}
            {lines.map((line) => {
              const person =
                line.speaker === "user"
                  ? null
                  : getDiscussionParticipant(line.speaker);
              return (
                <article
                  key={line.id}
                  className={`discussion-journal__line ${person ? "" : "is-user"}`}
                >
                  {person && <DiscussionPortrait person={person} decorative />}
                  <div>
                    <span>
                      {person
                        ? person.contextOnly
                          ? "Historical context · Adolf Hitler"
                          : person.name
                        : "You"}
                    </span>
                    <p>{line.content}</p>
                    {person && (
                      <AnswerEvidence
                        kind="interpretation"
                        sources={
                          line.sourceIds?.includes(person.id)
                            ? [
                                {
                                  id: person.id,
                                  ...person.source,
                                  notes: person.record,
                                },
                              ]
                            : []
                        }
                        reconstructed
                      />
                    )}
                    {person && (
                      <footer>
                        {line.mode === "demo"
                          ? "Prepared interpretation"
                          : "AI interpretation"}{" "}
                        · Not a quotation{" "}
                        {line.sourceIds?.includes(person.id) && (
                          <a
                            href={person.source.href}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Record ↗
                          </a>
                        )}
                        <button
                          onClick={() => {
                            showLine(line, true);
                            setJournal(false);
                          }}
                        >
                          Hear this perspective ↗
                        </button>
                      </footer>
                    )}
                  </div>
                </article>
              );
            })}
            <div ref={journalEnd} />
          </div>
          <footer className="discussion-journal__foot">
            Saved in this tab only. No background conversations or automatic
            ongoing API calls.
          </footer>
        </div>
      </dialog>
      {picker && <GroupDiscussionPicker onClose={() => setPicker(false)} />}
    </main>
  );
}
