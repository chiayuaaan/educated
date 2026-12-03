"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { HistoryEvent, EventClue } from "@/content/events";
import { WorldNav } from "./WorldNav";
import { TopicActivity } from "./RewardGate";
import { useNotesJournal } from "./NotesProvider";
import { MakeNotesLink } from "./MakeNotesLink";
import { AnswerEvidence } from "./AnswerEvidence";
import { readPrefilledQuestion } from "@/lib/learning-links";
import { VoiceInput, VoiceReply } from "./VoiceControls";
import {
  cleanEventProgress,
  eventBadge,
  eventCameraLayout,
  eventReplySchema,
  eventSafetyIssue,
  eventSafetyMessage,
  type EventProgress,
} from "@/lib/event-learning";
type Line = {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode?: "demo" | "live" | "guide";
  emotion?: string;
  sourceIds?: string[];
  answerType?: string;
};
type Camera = { yaw: number; pitch: number };
export function EventRoom({ event }: { event: HistoryEvent }) {
  useEffect(() => {
    const question = readPrefilledQuestion();
    if (question) setDraft(question);
  }, [event.slug]);
  const [size, setSize] = useState({ width: 1280, height: 800 }),
    [camera, setCamera] = useState<Camera>({ yaw: 0, pitch: 0 }),
    [dragging, setDragging] = useState(false),
    [inspect, setInspect] = useState<string | null>(null),
    [bubble, setBubble] = useState<Line | null>(null),
    [draft, setDraft] = useState(""),
    [busy, setBusy] = useState(false),
    [composerOpen, setComposerOpen] = useState(true),
    [error, setError] = useState(""),
    [mode, setMode] = useState<"demo" | "live" | null>(null),
    [lines, setLines] = useState<Line[]>([]),
    [journal, setJournal] = useState(false),
    [tab, setTab] = useState("Discoveries"),
    [choice, setChoice] = useState<number | null>(null),
    [progress, setProgress] = useState<EventProgress>({
      clues: [],
      quizPassed: false,
    }),
    [ready, setReady] = useState(false),
    [dictating, setDictating] = useState(false),
    [voicePlaying, setVoicePlaying] = useState(false);
  const stage = useRef<HTMLDivElement>(null),
    notebook = useRef<HTMLDialogElement>(null),
    controller = useRef<AbortController | null>(null),
    locked = useRef(false),
    history = useRef<Line[]>([]),
    hide = useRef<ReturnType<typeof setTimeout> | null>(null),
    frame = useRef(0),
    moving = useRef(false),
    current = useRef(camera),
    target = useRef(camera),
    reduced = useRef(false),
    drag = useRef<{
      x: number;
      y: number;
      yaw: number;
      pitch: number;
      moved: boolean;
    } | null>(null);
  const key = `educated:event:${event.slug}:v1`;
  const archiveForNotes = useNotesJournal(
    {
      id: `event:${event.slug}`,
      title: event.title,
      category: "Events",
      topicIds: [`event:${event.slug}`],
      messages: lines.slice(-40).map(({ role, content }) => ({
        role,
        content,
        speaker:
          role === "user" ? "You" : `${event.npc.name} (fictional guide)`,
      })),
    },
    ready,
  );
  function show(line: Line) {
    if (hide.current) clearTimeout(hide.current);
    setInspect(null);
    setBubble(line);
  }
  useEffect(() => {
    if (hide.current) clearTimeout(hide.current);
    if (!bubble || voicePlaying) return;
    hide.current = setTimeout(
      () => setBubble(null),
      Math.max(18000, Math.min(35000, bubble.content.length * 70)),
    );
    return () => {
      if (hide.current) clearTimeout(hide.current);
    };
  }, [bubble, voicePlaying]);
  const greeting: Line = {
    id: `greeting-${event.slug}`,
    role: "assistant",
    content: event.npc.greeting,
    mode: "guide",
    emotion: "neutral",
    sourceIds: [],
  };
  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    const observer = new ResizeObserver(() =>
      setSize({ width: node.clientWidth, height: node.clientHeight }),
    );
    observer.observe(node);
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      reduced.current = media.matches;
    };
    update();
    media.addEventListener("change", update);
    try {
      const stored = JSON.parse(sessionStorage.getItem(key) ?? "null");
      setProgress(cleanEventProgress(event, stored?.progress));
      if (Array.isArray(stored?.lines)) {
        const safe = stored.lines
          .slice(-40)
          .filter(
            (l: Line) =>
              l &&
              typeof l.id === "string" &&
              ["user", "assistant"].includes(l.role) &&
              typeof l.content === "string" &&
              l.content.length > 0 &&
              l.content.length <= 900 &&
              [undefined, "demo", "live", "guide"].includes(l.mode),
          )
          .map((l: Line) => ({
            id: l.id.slice(0, 80),
            role: l.role,
            content: l.content,
            mode: l.mode,
            answerType: l.answerType,
            sourceIds: Array.isArray(l.sourceIds)
              ? l.sourceIds.filter((id) =>
                  event.sources.some((s) => s.id === id),
                )
              : [],
          }));
        history.current = safe;
        setLines(safe);
      }
    } catch {
      /* A damaged local notebook starts a new visit. */
    }
    setReady(true);
    const opening = setTimeout(() => show(greeting), 650);
    const connection = new AbortController();
    fetch("/api/events", { signal: connection.signal })
      .then((r) => r.json())
      .then((d) => {
        if (d.mode === "demo" || d.mode === "live") setMode(d.mode);
      })
      .catch(() => {});
    return () => {
      observer.disconnect();
      media.removeEventListener("change", update);
      clearTimeout(opening);
      if (hide.current) clearTimeout(hide.current);
      cancelAnimationFrame(frame.current);
      controller.current?.abort();
      connection.abort();
    };
    // Event routes remount this component when the scene changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => {
    if (ready)
      try {
        sessionStorage.setItem(
          key,
          JSON.stringify({ progress, lines: lines.slice(-40) }),
        );
      } catch {
        /* The visit still works without persistence. */
      }
  }, [progress, lines, ready, key]);
  useEffect(() => {
    const node = notebook.current;
    if (journal && !node?.open) {
      node?.showModal();
    } else if (!journal && node?.open) node.close();
  }, [journal]);
  function look(yaw: number, pitch: number, instant = false) {
    target.current = {
      yaw: Math.max(-22, Math.min(22, yaw)),
      pitch: Math.max(-6, Math.min(6, pitch)),
    };
    if (instant || reduced.current) {
      cancelAnimationFrame(frame.current);
      moving.current = false;
      current.current = target.current;
      setCamera(target.current);
      return;
    }
    if (moving.current) return;
    moving.current = true;
    let last = 0;
    const tick = (now: number) => {
      const dt = Math.min(40, now - (last || now - 16));
      last = now;
      const blend = 1 - Math.exp(-dt / 135);
      const next = {
        yaw:
          current.current.yaw +
          (target.current.yaw - current.current.yaw) * blend,
        pitch:
          current.current.pitch +
          (target.current.pitch - current.current.pitch) * blend,
      };
      if (
        Math.abs(next.yaw - target.current.yaw) +
          Math.abs(next.pitch - target.current.pitch) <
        0.01
      ) {
        current.current = target.current;
        setCamera(target.current);
        moving.current = false;
        return;
      }
      current.current = next;
      setCamera(next);
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }
  const world = eventCameraLayout(
    size.width,
    size.height,
    camera.yaw,
    camera.pitch,
  );
  function point(x: number, y: number) {
    return {
      x: world.left + (world.width * x) / 100,
      y: world.top + (world.height * y) / 100,
    };
  }
  function lookAt(x: number) {
    const offset = world.width * (x / 100 - 0.5);
    const span = ((world.width - size.width) / 2) * 0.85;
    look(span ? (22 * offset) / span : 0, 0);
  }
  function discover(clue: EventClue) {
    setInspect(clue.id);
    setBubble(null);
    if (hide.current) clearTimeout(hide.current);
    setProgress((p) => ({ ...p, clues: [...new Set([...p.clues, clue.id])] }));
  }
  async function send(text: string, clueId?: string) {
    const question = text.trim();
    if (!question || locked.current || dictating) return;
    setComposerOpen(true);
    setDraft(question);
    if (eventSafetyIssue(question)) {
      setError(eventSafetyMessage);
      return;
    }
    locked.current = true;
    setBusy(true);
    setError("");
    setBubble(null);
    setInspect(null);
    if (hide.current) clearTimeout(hide.current);
    const abort = new AbortController();
    controller.current = abort;
    const timeout = setTimeout(() => abort.abort("timeout"), 110000);
    const prior = history.current;
    try {
      const response = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: abort.signal,
        body: JSON.stringify({
          eventSlug: event.slug,
          npcId: event.npc.id,
          message: question,
          clueId,
          history: prior
            .slice(-12)
            .map((l) => ({ role: l.role, content: l.content })),
        }),
      });
      const data = await response.json();
      if (abort.signal.aborted) return;
      if (!response.ok)
        throw Error(
          data.error || "The guide couldn’t answer. Please try again.",
        );
      const parsed = eventReplySchema.safeParse({
        answerType: data.answerType,
        reply: data.reply,
        emotion: data.emotion,
        sourceIds: data.sourceIds,
      });
      if (!parsed.success || !["live", "demo"].includes(data.mode))
        throw Error("The reply could not be verified.");
      const answer: Line = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: parsed.data.reply,
        emotion: parsed.data.emotion,
        sourceIds: parsed.data.sourceIds.filter((id) =>
          event.sources.some((s) => s.id === id),
        ),
        mode: data.mode,
        answerType: parsed.data.answerType,
      };
      const next = [
        ...prior,
        { id: crypto.randomUUID(), role: "user" as const, content: question },
        answer,
      ].slice(-40);
      history.current = next;
      setLines(next);
      setMode(data.mode);
      setDraft((value) => (value === question ? "" : value));
      lookAt(event.npc.x);
      show(answer);
    } catch (reason) {
      if (abort.signal.reason === "timeout")
        setError("The reply took too long. Your question is still here.");
      else if (reason instanceof Error && reason.name !== "AbortError")
        setError(reason.message);
    } finally {
      clearTimeout(timeout);
      if (controller.current === abort) {
        locked.current = false;
        setBusy(false);
      }
    }
  }
  function stop() {
    controller.current?.abort();
    setBusy(false);
    locked.current = false;
    setError("Paused. Your question is still here.");
  }
  function replay(line: Line) {
    setJournal(false);
    lookAt(event.npc.x);
    show(line);
  }
  const selected = event.clues.find((c) => c.id === inspect),
    npcPoint = point(event.npc.x, event.npc.feet - event.npc.height + 9),
    notePoint = selected ? point(selected.x, selected.y) : null;
  const alternate = busy || (!!bubble && bubble.emotion !== "neutral");
  const suggestions = event.clues
    .filter((c) => !progress.clues.includes(c.id))
    .concat(event.clues.filter((c) => progress.clues.includes(c.id)))
    .slice(0, 3);
  return (
    <main
      className={`event-room ${event.slug === "apollo-11" ? "event-room--moon" : ""} ${dragging ? "is-dragging" : ""} ${composerOpen ? "" : "is-exploring"}`}
      style={{ "--event-accent": event.accent } as CSSProperties}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !journal) {
          setInspect(null);
          setBubble(null);
        }
      }}
    >
      <div
        className="event-scene"
        ref={stage}
        tabIndex={0}
        role="region"
        aria-label={`${event.place} first-person scene. Drag to look around; arrow keys look, Home recentres.`}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (
            [
              "ArrowLeft",
              "ArrowRight",
              "ArrowUp",
              "ArrowDown",
              "Home",
            ].includes(e.key)
          ) {
            e.preventDefault();
            look(
              e.key === "Home"
                ? 0
                : target.current.yaw +
                    (e.key === "ArrowLeft"
                      ? -6
                      : e.key === "ArrowRight"
                        ? 6
                        : 0),
              e.key === "Home"
                ? 0
                : target.current.pitch +
                    (e.key === "ArrowUp" ? -2 : e.key === "ArrowDown" ? 2 : 0),
            );
          }
        }}
        onPointerDown={(e) => {
          if (
            e.button !== 0 ||
            (e.target as Element).closest(
              "button,a,input,textarea,[data-no-look]",
            )
          )
            return;
          drag.current = {
            x: e.clientX,
            y: e.clientY,
            ...current.current,
            moved: false,
          };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const dx = e.clientX - d.x,
            dy = e.clientY - d.y;
          if (Math.hypot(dx, dy) > 5) {
            if (!d.moved) e.currentTarget.setPointerCapture(e.pointerId);
            d.moved = true;
            setDragging(true);
            look(
              d.yaw - dx * (size.width < 760 ? 0.075 : 0.035),
              d.pitch + dy * 0.015,
              true,
            );
          }
        }}
        onPointerUp={() => {
          drag.current = null;
          setDragging(false);
        }}
        onPointerCancel={() => {
          drag.current = null;
          setDragging(false);
        }}
      >
        <div
          className="event-world"
          style={{
            width: world.width,
            height: world.height,
            left: world.left,
            top: world.top,
          }}
        >
          <img
            className="event-world__plate"
            src={event.image}
            alt={`${event.place}, ${event.date}. Illustrated educational reconstruction, not documentary evidence.`}
            draggable={false}
          />
          <button
            className={`event-npc ${bubble ? "is-speaking" : ""}`}
            aria-label={`Talk with ${event.npc.name}, ${event.npc.role}`}
            style={{
              left: `${event.npc.x}%`,
              top: `${event.npc.feet - event.npc.height}%`,
              width: `${event.npc.height / 1.6}%`,
              height: `${event.npc.height}%`,
            }}
            onClick={() => {
              setComposerOpen(true);
              lookAt(event.npc.x);
              show(
                [...history.current]
                  .reverse()
                  .find((l) => l.role === "assistant") ?? greeting,
              );
            }}
          >
            <span className="event-npc__shadow" />
            <span className="event-npc__sprite">
              <span
                style={{
                  left: `${-event.npc.column * 100}%`,
                  top: alternate ? "-100%" : "0%",
                }}
              />
            </span>
            <span className="event-npc__name">
              {event.npc.name} <i>↗</i>
            </span>
          </button>
          {event.clues.map((clue, i) => (
            <button
              key={clue.id}
              className={`event-clue-marker ${progress.clues.includes(clue.id) ? "is-found" : ""}`}
              style={{ left: `${clue.x}%`, top: `${clue.y}%` }}
              aria-label={`Inspect ${clue.title}`}
              aria-pressed={inspect === clue.id}
              onClick={() => discover(clue)}
            >
              <span>
                {progress.clues.includes(clue.id)
                  ? "✓"
                  : String(i + 1).padStart(2, "0")}
              </span>
              <small>{clue.title}</small>
            </button>
          ))}
        </div>
        {busy && (
          <div className="event-thinking" role="status">
            <i />
            <i />
            <i />
            <span>{event.npc.name} is considering your question…</span>
          </div>
        )}
        {bubble && (
          <article
            className="event-speech"
            key={bubble.id}
            data-no-look
            aria-live="polite"
            style={
              size.width < 760
                ? {}
                : {
                    left: Math.max(
                      24,
                      Math.min(size.width - 364, npcPoint.x + 175),
                    ),
                    top: Math.max(
                      115,
                      Math.min(size.height - 390, npcPoint.y + 10),
                    ),
                  }
            }
          >
            <header>
              <span>
                {event.npc.name}{" "}
                <i>
                  /{" "}
                  {bubble.mode === "guide"
                    ? "YOUR GUIDE"
                    : bubble.mode === "live"
                      ? "AI INTERPRETATION"
                      : "PREPARED REPLY"}
                </i>
              </span>
              <button
                aria-label="Dismiss guide reply"
                onClick={() => {
                  setBubble(null);
                }}
              >
                ×
              </button>
            </header>
            <p>{bubble.content}</p>
            <VoiceReply
              text={bubble.content}
              speaker={event.npc.name}
              contextKey={`${event.slug}:${bubble.id}`}
              disabled={busy}
              onPlaybackChange={setVoicePlaying}
            />
            <AnswerEvidence
              kind={bubble.answerType}
              onOpenChange={(open) => {
                if (open && hide.current) clearTimeout(hide.current);
              }}
              sources={event.sources
                .filter((s) => bubble.sourceIds?.includes(s.id))
                .map((s) => ({
                  ...s,
                  notes: event.clues
                    .filter((c) => c.source === s.id)
                    .map((c) => c.fact)
                    .join(" "),
                }))}
              reconstructed
            />
            <footer>Fictional guide · not a historical quotation</footer>
          </article>
        )}
        {selected && notePoint && (
          <article
            className="event-object-note"
            data-no-look
            style={
              size.width < 760
                ? {}
                : {
                    left: Math.max(
                      24,
                      Math.min(size.width - 350, notePoint.x - 155),
                    ),
                    top: Math.max(
                      120,
                      Math.min(size.height - 430, notePoint.y - 180),
                    ),
                  }
            }
            aria-label={`Discovery: ${selected.title}`}
          >
            <header>
              <span className="event-kicker">ADDED TO YOUR NOTEBOOK</span>
              <button
                aria-label="Close discovery"
                onClick={() => setInspect(null)}
              >
                ×
              </button>
            </header>
            <h2>{selected.title}</h2>
            <p>{selected.fact}</p>
            <button
              className="event-object-question"
              onClick={() => void send(selected.question, selected.id)}
            >
              Ask {event.npc.name} about this <span>↗</span>
            </button>
          </article>
        )}
      </div>
      <WorldNav current="events" light={event.slug === "apollo-11"} />
      {event.slug === "life-in-the-blitz" && (
        <TopicActivity topicId="blitz" compact />
      )}
      <div className="event-room-nav event-room-nav--context">
        <Link href={`/events?event=${event.slug}`}>← Events</Link>
        <button
          onClick={() => {
            setTab("Discoveries");
            setJournal(true);
          }}
        >
          Field notebook <span>{progress.clues.length}/3</span> ↗
        </button>
      </div>
      <div className="event-location">
        <span className="event-kicker">
          {event.category} / {event.date}
        </span>
        <h1>{event.place}</h1>
        <p>
          {event.contentNote ??
            "An illustrated reconstruction. Look closely; ask freely."}
        </p>
      </div>
      <div className="event-look-hud">
        <button
          onClick={() => look(target.current.yaw - 7, 0)}
          aria-label="Look left in the event"
        >
          ←
        </button>
        <span>DRAG TO LOOK AROUND</span>
        <button
          onClick={() => look(target.current.yaw + 7, 0)}
          aria-label="Look right in the event"
        >
          →
        </button>
        <button
          onClick={() => {
            setComposerOpen(true);
            lookAt(event.npc.x);
            show(greeting);
          }}
          aria-label="Find the guide"
        >
          ◎
        </button>
        <button
          className="event-look-hud__mode"
          onClick={() => {
            setComposerOpen((open) => !open);
            setBubble(null);
          }}
          aria-label={
            composerOpen
              ? "Explore without the question bar"
              : "Show the question bar"
          }
          aria-pressed={!composerOpen}
        >
          {composerOpen ? "Explore" : "Ask ↗"}
        </button>
      </div>
      <div className="event-composer-wrap" hidden={!composerOpen}>
        <div
          className="event-suggestions"
          aria-label="Suggested guide questions"
        >
          {suggestions.map((clue) => (
            <button
              key={clue.id}
              disabled={busy}
              onClick={() => void send(clue.question, clue.id)}
            >
              {clue.question}
              <span>↗</span>
            </button>
          ))}
        </div>
        <div className="event-error" role="status">
          {error}
        </div>
        <form
          className="event-composer"
          onSubmit={(e) => {
            e.preventDefault();
            void send(draft);
          }}
        >
          <span className="event-composer__speaker">
            <i />
            {event.npc.name}
          </span>
          <textarea
            rows={1}
            aria-label={`Your question for ${event.npc.name}`}
            maxLength={600}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setError("");
            }}
            placeholder={`What would you like to ask ${event.npc.name}?`}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                void send(draft);
              }
            }}
          />
          {busy ? (
            <button type="button" onClick={stop} aria-label="Stop guide reply">
              ■
            </button>
          ) : (
            <button
              disabled={!draft.trim() || dictating}
              aria-label="Ask the event guide"
              type="submit"
            >
              ↑
            </button>
          )}
        </form>
        <VoiceInput
          value={draft}
          onChange={setDraft}
          contextKey={event.slug}
          disabled={busy || !composerOpen}
          onActiveChange={setDictating}
        />
        <div className="event-composer-foot">
          <span>
            {mode === "live"
              ? "AI conversation"
              : mode === "demo"
                ? "Prepared conversation"
                : "Connecting"}{" "}
            · {event.npc.role}
          </span>
          <button
            onClick={() => {
              setTab("Conversation");
              setJournal(true);
            }}
          >
            Revisit conversation ↗
          </button>
        </div>
      </div>
      <dialog
        ref={notebook}
        className="event-notebook"
        aria-labelledby="event-notebook-title"
        onClose={() => setJournal(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setJournal(false);
        }}
      >
        <div className="event-notebook__shell">
          <header>
            <div>
              <span className="event-kicker">
                A SMALL RECORD OF WHAT YOU NOTICED
              </span>
              <h2 id="event-notebook-title">Your field notebook.</h2>
              <p>
                {event.place} · {event.date}
              </p>
            </div>
            <button
              aria-label="Close field notebook"
              onClick={() => setJournal(false)}
            >
              ×
            </button>
          </header>
          <nav aria-label="Notebook sections">
            {["Discoveries", "Quick challenge", "Conversation"].map((t) => (
              <button
                key={t}
                aria-pressed={tab === t}
                onClick={() => setTab(t)}
              >
                {t}
                {t === "Discoveries" && <span>{progress.clues.length}/3</span>}
              </button>
            ))}
          </nav>
          <div className="event-notebook__pages">
            {tab === "Discoveries" && (
              <>
                <div className="event-notebook__mission">
                  <span>{eventBadge(progress) ? "✳" : "◎"}</span>
                  <div>
                    <h3>
                      {eventBadge(progress)
                        ? "Thoughtful observer."
                        : "Three clues. One connection."}
                    </h3>
                    <p>
                      {eventBadge(progress)
                        ? "You inspected all three clues and connected them in the challenge. Your learning stamp is saved in this tab."
                        : "Find three details in the scene, then try the short challenge. No timer. No pressure."}
                    </p>
                    <button onClick={() => setTab("Quick challenge")}>
                      Try the challenge ↗
                    </button>
                  </div>
                </div>
                <div className="event-notebook__clues">
                  {event.clues.map((clue, i) => (
                    <article key={clue.id}>
                      <span className="event-kicker">
                        0{i + 1} /{" "}
                        {progress.clues.includes(clue.id)
                          ? "NOTICED"
                          : "STILL TO FIND"}
                      </span>
                      <h3>{clue.title}</h3>
                      <p>
                        {progress.clues.includes(clue.id)
                          ? clue.fact
                          : "There is a small detail waiting for you in the scene."}
                      </p>
                      <button
                        onClick={() => {
                          setJournal(false);
                          setComposerOpen(false);
                          setBubble(null);
                          lookAt(clue.x);
                          if (progress.clues.includes(clue.id)) discover(clue);
                        }}
                      >
                        Find it in the scene ↗
                      </button>
                    </article>
                  ))}
                </div>
                <div className="event-notebook__sources">
                  <h3>The record behind the reconstruction</h3>
                  <p>
                    {event.intro} {event.npc.role}. The setting and dialogue are
                    educational interpretations, not eyewitness evidence.
                  </p>
                  {event.sources.map((source) => (
                    <a
                      key={source.id}
                      href={source.href}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {source.label} ↗
                    </a>
                  ))}
                  <h3>Follow your curiosity</h3>
                  {event.slug === "life-in-the-blitz" && (
                    <Link href="/roleplay/dunkirk">
                      Step into a soldier’s story · Dunkirk, 1940 ↗
                    </Link>
                  )}
                  {event.related.map((item) => (
                    <Link key={item.href} href={item.href}>
                      {item.label} ↗
                    </Link>
                  ))}
                </div>
              </>
            )}
            {tab === "Quick challenge" && (
              <section className="event-notebook__quiz">
                {event.slug === "life-in-the-blitz" && (
                  <>
                    <TopicActivity topicId="blitz" />
                    <p className="event-kicker">
                      This scene check earns a notebook stamp. The learning
                      playground has the diamond activities.
                    </p>
                  </>
                )}
                <span className="event-kicker">ONE THING TO TAKE WITH YOU</span>
                <h3>{event.quiz.question}</h3>
                <div>
                  {event.quiz.options.map((option, i) => (
                    <button
                      key={option}
                      aria-pressed={choice === i}
                      className={
                        choice === i
                          ? choice === event.quiz.answer
                            ? "is-correct"
                            : "is-retry"
                          : ""
                      }
                      onClick={() => {
                        setChoice(i);
                        if (i === event.quiz.answer)
                          setProgress((p) => ({ ...p, quizPassed: true }));
                      }}
                    >
                      <span>{String.fromCharCode(65 + i)}</span>
                      {option}
                    </button>
                  ))}
                </div>
                {choice !== null && (
                  <p className="event-quiz-feedback" role="status">
                    {choice === event.quiz.answer
                      ? "That’s the connection. "
                      : "Look again. "}
                    {event.quiz.explanation}
                  </p>
                )}
                {progress.quizPassed && (
                  <p className="event-kicker">
                    CHALLENGE COMPLETED{" "}
                    {progress.clues.length === 3
                      ? "· THOUGHTFUL OBSERVER STAMP EARNED"
                      : "· FIND THE REMAINING CLUES FOR YOUR STAMP"}
                  </p>
                )}
                <button
                  className="event-back-to-scene"
                  onClick={() => setJournal(false)}
                >
                  Back to the scene ↗
                </button>
              </section>
            )}
            {tab === "Conversation" && (
              <section className="event-notebook__conversation">
                <MakeNotesLink
                  threadId={`event:${event.slug}`}
                  onPrepare={archiveForNotes}
                />
                <p className="event-notebook__disclaimer">
                  A fictional composite guide, not authentic testimony. Device
                  read-aloud uses a standard browser voice.
                </p>
                {!lines.length && (
                  <p>
                    Your conversation will appear here after your first
                    question.
                  </p>
                )}
                {lines.map((line) => (
                  <article
                    key={line.id}
                    className={line.role === "user" ? "is-you" : ""}
                  >
                    <span className="event-kicker">
                      {line.role === "user"
                        ? "YOU"
                        : `${event.npc.name} / ${line.mode === "live" ? "AI INTERPRETATION" : "PREPARED REPLY"}`}
                    </span>
                    <p>{line.content}</p>
                    {line.role === "assistant" && (
                      <footer>
                        <button onClick={() => replay(line)}>
                          Show in the scene ↗
                        </button>
                        {event.sources
                          .filter((s) => line.sourceIds?.includes(s.id))
                          .map((source) => (
                            <a
                              key={source.id}
                              href={source.href}
                              target="_blank"
                              rel="noreferrer"
                            >
                              Source ↗
                            </a>
                          ))}
                      </footer>
                    )}
                  </article>
                ))}
              </section>
            )}
          </div>
          <footer className="event-notebook__foot">
            Saved in this browser tab only.{" "}
            <button onClick={() => setJournal(false)}>Keep exploring ↗</button>
          </footer>
        </div>
      </dialog>
    </main>
  );
}
