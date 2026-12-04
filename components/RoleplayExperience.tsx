"use client";
import Link from "next/link";
import { BrandLogo } from "./BrandLogo";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
  dunkirkStory,
  historicalTimeline,
  historicalSources,
  roleplayImages,
  roleplayPlaces,
} from "@/content/roleplay";
import {
  choose,
  meets,
  relationshipText,
  type PersonId,
  type Progress,
  type Run,
} from "@/lib/roleplay";
import { useRoleplay } from "./useRoleplay";
import { useNotesJournal } from "./NotesProvider";
import {
  roleplayConversations,
  stageForScene,
} from "@/content/roleplay-staging";
import { dialogueChunks, sceneDialogue } from "@/lib/roleplay-presentation";

export function RoleplayDialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    returnFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    returnFocus.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.showModal();
    return () => {
      document.body.style.overflow = overflow;
      returnFocus.current?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="rp-dialog"
      aria-labelledby="rp-dialog-title"
      onCancel={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <header>
        <h2 id="rp-dialog-title">{title}</h2>
        <button aria-label="Close panel" onClick={close}>
          ×
        </button>
      </header>
      {children}
    </dialog>
  );
}
export function HistoricalMap({ run }: { run: Run }) {
  const [selected, setSelected] = useState(dunkirkStory.scenes[run.scene].map);
  const visited = new Set(run.visited.map((id) => dunkirkStory.scenes[id].map));
  const place = roleplayPlaces.find((p) => p.id === selected)!;
  return (
    <div className="rp-map-panel">
      <p className="rp-small">
        A schematic for orientation. Distances and the fictional section’s route
        are not a military map or a reconstruction of a real unit.
      </p>
      <svg
        className="rp-map"
        viewBox="0 0 600 440"
        role="img"
        aria-label="Schematic map of the journey from the Bergues area to Dunkirk, across the Channel and toward England"
      >
        <path className="rp-map-land" d="M0 0H205L173 46 137 64 99 72 0 72Z" />
        <path
          className="rp-map-land"
          d="M600 87L480 105 390 154 270 165 219 218 0 264V440H600Z"
        />
        <text x="280" y="75" className="rp-map-sea">
          THE CHANNEL
        </text>
        <path
          className="rp-map-route"
          d="M420 344Q300 318 312 295T438 211L420 128 318 101 210 75 90 48"
        />
        {roleplayPlaces.map((p) => (
          <g key={p.id}>
            <circle
              cx={p.x * 6}
              cy={p.y * 4.4}
              r={p.id === selected ? 9 : 5}
              className={visited.has(p.id) ? "is-visited" : ""}
            />
            <text x={p.x * 6 + 13} y={p.y * 4.4 + 4}>
              {p.name}
            </text>
          </g>
        ))}
      </svg>
      <div className="rp-map-locations" aria-label="Journey locations">
        {roleplayPlaces.map((p) => (
          <button
            key={p.id}
            aria-pressed={selected === p.id}
            onClick={() => setSelected(p.id)}
          >
            {visited.has(p.id) ? "●" : "○"} {p.name}
          </button>
        ))}
      </div>
      <p className="rp-map-status">
        <strong>{place.name}</strong> ·{" "}
        {selected === dunkirkStory.scenes[run.scene].map
          ? "Your current location"
          : visited.has(selected)
            ? "Part of your journey"
            : "Not reached on this journey"}
      </p>
      <h3>The wider timeline</h3>
      <div className="rp-history-timeline">
        {historicalTimeline.map((item) => (
          <article key={item.date}>
            <span>{item.date}</span>
            <h4>{item.title}</h4>
            <p>{item.text}</p>
            <a
              href={historicalSources.find((s) => s.id === item.source)!.url}
              target="_blank"
              rel="noreferrer"
            >
              Historical source ↗
            </a>
          </article>
        ))}
      </div>
    </div>
  );
}
export function JournalContent({
  run,
  progress,
}: {
  run: Run;
  progress: Progress;
}) {
  const discoveries = run.visited.flatMap((id) =>
    (dunkirkStory.scenes[id].inspections ?? []).filter((i) =>
      progress.inspections.includes(`${id}:${i.id}`),
    ),
  );
  return (
    <div className="rp-journal">
      <p className="rp-kicker">Daniel Reed · A fictional wartime notebook</p>
      <h3>What I remember.</h3>
      {!run.decisions.length && (
        <p>
          The first page is still blank. Decisions and discoveries will be kept
          here as you go.
        </p>
      )}
      <ol>
        {run.decisions.map((decision, index) => {
          const s = dunkirkStory.scenes[decision.scene],
            choice = s.choices.find((c) => c.id === decision.choice)!;
          return (
            <li key={`${decision.scene}-${index}`}>
              <span>
                {s.date} · {s.place}
              </span>
              <h4>{choice.label}</h4>
              <p>{choice.consequence}</p>
            </li>
          );
        })}
      </ol>
      <h3>Things I noticed.</h3>
      {!discoveries.length ? (
        <p className="rp-small">
          Look for the small inspection markers in a scene. Optional discoveries
          will be kept here.
        </p>
      ) : (
        discoveries.map((item) => (
          <article className="rp-journal-discovery" key={item.id}>
            <h4>{item.label}</h4>
            <p>{item.text}</p>
            {item.source && (
              <a
                href={historicalSources.find((s) => s.id === item.source)!.url}
                target="_blank"
                rel="noreferrer"
              >
                Open the historical source ↗
              </a>
            )}
          </article>
        ))
      )}
    </div>
  );
}
export function PeopleContent({ run }: { run: Run }) {
  const encountered = new Set(
    run.visited.map((id) => dunkirkStory.scenes[id].npc),
  );
  return (
    <div className="rp-relationships">
      <p className="rp-small">
        Relationships are remembered through what happened, not a score.
        “Separated” means Daniel does not know their fate.
      </p>
      {dunkirkStory.people.map((person) => (
        <article
          key={person.id}
          className={!encountered.has(person.id) ? "is-unknown" : ""}
        >
          <img
            src={roleplayImages[person.image].src}
            alt={roleplayImages[person.image].alt}
          />
          <div>
            <span className="rp-kicker">{person.role}</span>
            <h3>{person.name}</h3>
            <p>{person.description}</p>
            <p className="rp-relationship-state">
              {encountered.has(person.id)
                ? relationshipText(run, person.id)
                : "Not encountered on this journey."}
            </p>
          </div>
        </article>
      ))}
    </div>
  );
}
function useAmbientSound(on: boolean, atmosphere: string, reduced: boolean) {
  useEffect(() => {
    if (!on) return;
    const Audio = window.AudioContext;
    if (!Audio) return;
    const ctx = new Audio();
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++)
      data[i] = (Math.random() * 2 - 1) * (atmosphere === "room" ? 0.2 : 0.6);
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    filter.type = "lowpass";
    filter.frequency.value = atmosphere === "rain" ? 1200 : 450;
    gain.gain.value = reduced ? 0.025 : 0.035;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
    void ctx.resume().catch(() => {});
    return () => {
      source.stop();
      void ctx.close();
    };
  }, [on, atmosphere, reduced]);
}
export function RoleplayExperience() {
  const router = useRouter();
  const { progress, run, save, ready, stored } = useRoleplay();
  const [panel, setPanel] = useState<
    "Journal" | "People" | "Map & timeline" | "Settings" | null
  >(null);
  const [inspection, setInspection] = useState<string | null>(null),
    [hidden, setHidden] = useState(false),
    [talking, setTalking] = useState(false),
    [topic, setTopic] = useState<string | null>(null);
  const [sound, setSound] = useState(false),
    [captions, setCaptions] = useState(true),
    [textSize, setTextSize] = useState(100),
    [reduced, setReduced] = useState(false);
  const [busy, setBusy] = useState(false),
    [imageFailed, setImageFailed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    heading = useRef<HTMLHeadingElement>(null),
    firstChoice = useRef<HTMLButtonElement>(null),
    locked = useRef(false);
  const scene = dunkirkStory.scenes[run.scene],
    person = dunkirkStory.people.find((p) => p.id === scene.npc);
  const item = scene.inspections?.find((i) => i.id === inspection);
  const beats = useMemo(
    () => sceneDialogue(scene, run, roleplayConversations[scene.id]),
    [scene, run],
  );
  const stage = stageForScene(scene, run);
  const cursor =
    progress.playback?.scene === scene.id
      ? Math.min(progress.playback.beat, beats.length)
      : 0;
  const choices = scene.choices.filter((choice) => meets(run, choice.when));
  const choosing =
    cursor >= beats.length && choices.length > 1 && !topic && !talking;
  const beat = beats[Math.min(cursor, beats.length - 1)];
  const lastScene = useRef(run.scene);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(media.matches);
    try {
      const p = JSON.parse(
        localStorage.getItem("educated:roleplay:preferences") ?? "null",
      );
      if (p) {
        if ([100, 115, 130].includes(p.textSize)) setTextSize(p.textSize);
        if (typeof p.captions === "boolean") setCaptions(p.captions);
        if (typeof p.reduced === "boolean")
          setReduced(p.reduced || media.matches);
      }
    } catch {
      /* Defaults remain usable. */
    }
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(
        "educated:roleplay:preferences",
        JSON.stringify({ textSize, reduced, captions }),
      );
    } catch {
      /* Session settings still work. */
    }
  }, [ready, textSize, reduced, captions]);
  useEffect(() => {
    if (lastScene.current === run.scene) return;
    lastScene.current = run.scene;
    setTopic(null);
    setTalking(false);
    setInspection(null);
    setImageFailed(false);
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [run.scene]);
  useEffect(() => {
    if (!ready || !scene) return;
    const ids = new Set(
      scene.choices.flatMap((c) =>
        typeof c.to === "string" ? [c.to] : c.to.map((r) => r.to),
      ),
    );
    for (const id of ids) {
      const image = new Image();
      const nextScene = dunkirkStory.scenes[id];
      image.src = roleplayImages[stageForScene(nextScene, run).background].src;
    }
  }, [ready, scene]);
  useAmbientSound(sound, scene.atmosphere ?? "room", reduced);
  const archive = useNotesJournal(
    {
      id: "roleplay:dunkirk",
      title: "The road to Dunkirk · My journey",
      category: "Events",
      topicIds: [],
      messages: run.decisions.slice(-30).map((d) => ({
        role: "user" as const,
        content: `${dunkirkStory.scenes[d.scene].title}: ${dunkirkStory.scenes[d.scene].choices.find((c) => c.id === d.choice)!.label}. Fictional role-play decision.`,
        speaker: "Daniel Reed (fictional player character)",
      })),
    },
    false,
  );
  const makeChoice = useCallback(
    (id: string) => {
      if (locked.current || !ready) return;
      locked.current = true;
      setBusy(true);
      const next = choose(dunkirkStory, run, id);
      if (next === run) {
        locked.current = false;
        setBusy(false);
        return;
      }
      timer.current = setTimeout(
        () => {
          save((previous) => ({
            ...previous,
            decisions: next.decisions,
            playback: undefined,
          }));
          locked.current = false;
          setBusy(false);
        },
        reduced ? 0 : 260,
      );
    },
    [ready, run, save, reduced],
  );
  function inspect(id: string) {
    setInspection(id);
    save((previous) => ({
      ...previous,
      inspections: [...new Set([...previous.inspections, `${scene.id}:${id}`])],
    }));
  }
  function ask(id: string) {
    if (!person) return;
    setTopic(id);
    setTalking(false);
    setAnswerCursor(0);
    save((previous) => ({
      ...previous,
      talks: [
        ...previous.talks,
        { scene: scene.id, person: person.id, topic: id },
      ].slice(-100),
    }));
  }
  const answer = person?.topics.find((t) => t.id === topic);
  const answerText =
    answer?.variations?.find((v) => meets(run, v.when))?.text ?? answer?.answer;
  const [answerCursor, setAnswerCursor] = useState(0);
  const answerBeats = answerText ? dialogueChunks(answerText) : [];
  const displayed =
    topic && person
      ? {
          speaker: person.id,
          text: answerBeats[Math.min(answerCursor, answerBeats.length - 1)],
        }
      : beat;
  const speaker =
    displayed.speaker === "narrator"
      ? ""
      : displayed.speaker === "daniel"
        ? "Daniel · Your thoughts"
        : dunkirkStory.people.find((p) => p.id === displayed.speaker)?.name;
  const advance = useCallback(() => {
    if (!ready || busy || hidden || panel || inspection || talking || choosing)
      return;
    if (topic) {
      if (answerCursor < answerBeats.length - 1)
        setAnswerCursor(answerCursor + 1);
      else {
        setTopic(null);
        setAnswerCursor(0);
      }
      return;
    }
    if (cursor < beats.length - 1)
      save((previous) => ({
        ...previous,
        playback: { scene: scene.id, beat: cursor + 1 },
      }));
    else if (choices.length > 1)
      save((previous) => ({
        ...previous,
        playback: { scene: scene.id, beat: beats.length },
      }));
    else if (choices.length === 1) makeChoice(choices[0].id);
    else router.push("/roleplay/dunkirk/debrief");
  }, [
    ready,
    busy,
    hidden,
    panel,
    inspection,
    talking,
    choosing,
    topic,
    answerCursor,
    answerBeats.length,
    cursor,
    beats.length,
    choices,
    save,
    scene.id,
    makeChoice,
    router,
  ]);
  useEffect(() => {
    if (choosing || talking)
      firstChoice.current?.focus({ preventScroll: true });
  }, [choosing, talking]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (
        event.repeat ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        !["Enter", " ", "ArrowRight"].includes(event.key) ||
        target?.closest("button,a,input,textarea,select,dialog")
      )
        return;
      event.preventDefault();
      advance();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [advance]);
  if (!ready)
    return (
      <main className="rp-loading">
        <span className="rp-kicker">Educated? · Historical role-play</span>
        <p>Finding your place on the road…</p>
      </main>
    );
  return (
    <main
      className={`rp-experience rp-vn ${reduced ? "rp-reduced" : ""} ${hidden ? "rp-observing" : ""} ${busy ? "rp-transitioning" : ""} ${choosing || talking ? "rp-vn-choosing" : ""}`}
      style={{ "--rp-text-scale": textSize / 100 } as CSSProperties}
    >
      <div className="rp-scene-visual" key={scene.id}>
        <img
          src={roleplayImages[stage.background].src}
          alt={roleplayImages[stage.background].alt}
          fetchPriority="high"
          onError={() => setImageFailed(true)}
        />
        <div className="rp-scene-shade" />
        {!reduced && scene.atmosphere === "rain" && (
          <div className="rp-rain" aria-hidden="true" />
        )}
      </div>
      {stage.actors.length > 0 && (
        <div
          className={`rp-actor-stage ${stage.actors.length > 1 ? "rp-actor-stage--pair" : ""}`}
          aria-label="Characters in the scene"
        >
          {stage.actors.map((id, index) => {
            const actor = dunkirkStory.people.find((p) => p.id === id)!;
            return (
              <img
                key={id}
                className={`rp-actor rp-actor--${index} ${displayed.speaker === id ? "rp-actor--speaking" : ""}`}
                src={`/images/roleplay/${id}-sprite.webp`}
                alt={`${actor.name}, standing in front of you. AI-generated fictional character.`}
              />
            );
          })}
        </div>
      )}
      {!hidden && (
        <button
          className="rp-advance-zone"
          aria-label="Continue dialogue"
          aria-describedby="rp-current-dialogue"
          disabled={busy || choosing || talking || !!panel || !!inspection}
          onClick={advance}
        />
      )}
      {imageFailed && (
        <p className="rp-image-error">
          The scene image could not load. The story and decisions remain
          available.
        </p>
      )}
      <header className="rp-scene-header">
        <Link href="/" className="rp-scene-brand" aria-label="Educated home">
          <BrandLogo light />
        </Link>
        <div>
          <button onClick={() => setPanel("Journal")}>Journal</button>
          <button onClick={() => setPanel("People")}>People</button>
          <button onClick={() => setPanel("Map & timeline")}>
            Map & timeline
          </button>
          <button
            aria-label="Experience settings"
            onClick={() => setPanel("Settings")}
          >
            Settings
          </button>
          <Link href="/roleplay">Save & exit ↗</Link>
        </div>
      </header>
      <div className="rp-scene-place">
        <span className="rp-kicker">
          Chapter {String(scene.chapter).padStart(2, "0")} / 05 · {scene.date}
        </span>
        <h1 ref={heading} tabIndex={-1}>
          {scene.title}
        </h1>
        <span>{scene.place}</span>
      </div>
      {!hidden && !scene.ending && (
        <div className="rp-hotspots" aria-label="Optional scene discoveries">
          {scene.inspections?.map((i, index) => (
            <button
              key={i.id}
              style={{ left: `${i.x}%`, top: `${i.y}%` }}
              onClick={() => inspect(i.id)}
              aria-label={`Inspect ${i.label}`}
            >
              <span>{index + 1}</span>
              <small>{i.label}</small>
            </button>
          ))}
        </div>
      )}
      <button
        className="rp-observe-toggle"
        aria-pressed={hidden}
        onClick={() => setHidden(!hidden)}
      >
        {hidden ? "Return to the story" : "Just look"}{" "}
        <span>{hidden ? "↙" : "⤢"}</span>
      </button>
      {!hidden && (
        <section className="rp-vn-dialogue" aria-label="Current dialogue">
          <div className="rp-vn-dialogue-inner">
            <p className="rp-vn-speaker">
              {speaker || (scene.ending ? scene.ending.tone : "The journey")}
            </p>
            <p
              id="rp-current-dialogue"
              className="rp-vn-line"
              aria-live="polite"
              aria-atomic="true"
              onClick={advance}
            >
              {displayed.text}
            </p>
            <div className="rp-vn-dialogue-tools">
              {person && (
                <button
                  className="rp-vn-ask"
                  aria-expanded={talking}
                  onClick={() => {
                    setTalking(!talking);
                    setTopic(null);
                  }}
                >
                  Ask {person.name} <span>+</span>
                </button>
              )}
              {topic && (
                <span className="rp-vn-memory">
                  {progress.talks.filter(
                    (t) => t.person === person?.id && t.topic === topic,
                  ).length > 1
                    ? "You have spoken about this before"
                    : "A moment in the conversation"}
                </span>
              )}
              <button
                className="rp-vn-next"
                onClick={advance}
                disabled={busy || choosing || talking}
                aria-label={
                  scene.ending && cursor === beats.length - 1
                    ? "Open the debrief"
                    : "Next dialogue"
                }
              >
                <span>
                  {choosing
                    ? "Choose your response"
                    : talking
                      ? "Ask a question"
                      : "Click anywhere to continue"}
                </span>
                <span aria-hidden="true">▸</span>
              </button>
            </div>
          </div>
        </section>
      )}
      {!hidden && (choosing || talking) && (
        <section className="rp-vn-choices" aria-labelledby="rp-choice-heading">
          <div
            className="rp-vn-choice-list"
            role="group"
            aria-label={
              talking
                ? `Questions for ${person?.name}`
                : "Choose your next action"
            }
          >
            <h2 id="rp-choice-heading">
              {talking ? `Ask ${person?.name}` : "What do you do?"}
            </h2>
            {talking && person ? (
              <>
                {person.topics.map((t, index) => (
                  <button
                    ref={index === 0 ? firstChoice : undefined}
                    key={t.id}
                    onClick={() => ask(t.id)}
                  >
                    <span>{t.label}</span>
                    <span aria-hidden="true">↗</span>
                  </button>
                ))}
                <button
                  className="rp-vn-return"
                  onClick={() => setTalking(false)}
                >
                  Return to the story
                </button>
              </>
            ) : (
              choices.map((choice, index) => (
                <button
                  ref={index === 0 ? firstChoice : undefined}
                  disabled={busy}
                  key={choice.id}
                  onClick={() => makeChoice(choice.id)}
                >
                  <span>
                    <strong>{choice.label}</strong>
                    <small>{choice.detail}</small>
                  </span>
                  <span aria-hidden="true">↗</span>
                </button>
              ))
            )}
            {!talking && (
              <p>Take your time. The story waits for your decision.</p>
            )}
          </div>
        </section>
      )}
      <footer className="rp-scene-footer">
        <span>
          {stored
            ? "Saved on this browser"
            : "Storage unavailable · progress lasts in this tab"}
        </span>
        {captions && sound && (
          <span className="rp-ambient-caption">
            [
            {scene.atmosphere === "sea"
              ? "A low wash of sea and wind"
              : scene.atmosphere === "rain"
                ? "Soft rain and wind"
                : "A quiet ambient hush"}
            ]
          </span>
        )}
        <button onClick={() => setSound(!sound)} aria-pressed={sound}>
          Sound {sound ? "on" : "off"}
        </button>
        <span>AI-generated reconstruction</span>
      </footer>
      {panel && (
        <RoleplayDialog
          title={
            panel === "Map & timeline"
              ? "Your place in history."
              : panel === "Journal"
                ? "The notebook."
                : panel === "People"
                  ? "The people beside you."
                  : "Make room for yourself."
          }
          close={() => setPanel(null)}
        >
          {panel === "Journal" && (
            <>
              <JournalContent run={run} progress={progress} />
              <div className="rp-panel-actions">
                <Link href="/roleplay/dunkirk/debrief">
                  Review the path so far ↗
                </Link>
                <Link href="/field-notes" onClick={() => archive()}>
                  Keep decisions in Field notes ↗
                </Link>
              </div>
            </>
          )}
          {panel === "People" && <PeopleContent run={run} />}
          {panel === "Map & timeline" && <HistoricalMap run={run} />}
          {panel === "Settings" && (
            <div className="rp-settings">
              <label>
                Text size
                <select
                  value={textSize}
                  onChange={(e) => setTextSize(Number(e.target.value))}
                >
                  <option value={100}>Standard</option>
                  <option value={115}>Larger</option>
                  <option value={130}>Largest</option>
                </select>
              </label>
              <label>
                <span>
                  Reduced motion
                  <small>No animated rain or scene movement.</small>
                </span>
                <input
                  type="checkbox"
                  checked={reduced}
                  onChange={(e) => setReduced(e.target.checked)}
                />
              </label>
              <label>
                <span>
                  Ambient captions
                  <small>
                    Show text for the optional sound texture. All dialogue stays
                    readable.
                  </small>
                </span>
                <input
                  type="checkbox"
                  checked={captions}
                  onChange={(e) => setCaptions(e.target.checked)}
                />
              </label>
              <label>
                <span>
                  Ambient sound
                  <small>
                    A subtle generated texture; no sudden effects or combat
                    sounds.
                  </small>
                </span>
                <input
                  type="checkbox"
                  checked={sound}
                  onChange={(e) => setSound(e.target.checked)}
                />
              </label>
              <p>
                There are no timed choices. Your journal is saved locally. No
                microphone or AI service is used in this story.
              </p>
              <Link className="rp-button" href="/roleplay">
                Save & leave the experience ↗
              </Link>
            </div>
          )}
        </RoleplayDialog>
      )}
      {item && (
        <RoleplayDialog title={item.label} close={() => setInspection(null)}>
          <div className="rp-inspection">
            <p className="rp-kicker">A detail, kept in your notebook</p>
            <p>{item.text}</p>
            {item.source && (
              <a
                href={historicalSources.find((s) => s.id === item.source)!.url}
                target="_blank"
                rel="noreferrer"
              >
                Read the historical source ↗
              </a>
            )}
            <button className="rp-button" onClick={() => setInspection(null)}>
              Back to the scene →
            </button>
          </div>
        </RoleplayDialog>
      )}
    </main>
  );
}
