"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { WorldNav } from "./WorldNav";
import { useRoleplay } from "./useRoleplay";
import { HistoricalSources } from "./RoleplayLibrary";
import {
  HistoricalMap,
  JournalContent,
  PeopleContent,
  RoleplayDialog,
} from "./RoleplayExperience";
import { dunkirkStory, roleplayImages } from "@/content/roleplay";
import {
  availableChoices,
  choose,
  emptyProgress,
  replay,
  rewind,
  type Progress,
} from "@/lib/roleplay";
export function RoleplayDecisionTree({
  progress,
  onReplay,
}: {
  progress: Progress;
  onReplay: (count: number) => void;
}) {
  const [expanded, setExpanded] = useState<number | null>(null);
  return (
    <section
      className="rp-decision-tree"
      aria-label="Your branching decision tree"
    >
      <div className="rp-tree-legend">
        <span>● Your route</span>
        <span>○ Another available choice</span>
      </div>
      {progress.decisions.length === 0 && (
        <p>Your route will appear after your first decision.</p>
      )}
      {progress.decisions.map((decision, index) => {
        const scene = dunkirkStory.scenes[decision.scene],
          snapshot = replay(dunkirkStory, progress.decisions.slice(0, index)),
          selected = scene.choices.find((c) => c.id === decision.choice)!,
          alternatives = availableChoices(dunkirkStory, snapshot).filter(
            (c) => c.id !== selected.id,
          );
        return (
          <article className="rp-tree-node" key={`${index}-${scene.id}`}>
            <div className="rp-tree-context">
              <span className="rp-kicker">
                {String(index + 1).padStart(2, "0")} · {scene.date}
              </span>
              <h3>{scene.title}</h3>
            </div>
            <div className="rp-tree-path">
              <p>{selected.label}</p>
              <small>{selected.consequence}</small>
              <button
                aria-expanded={expanded === index}
                onClick={() => setExpanded(expanded === index ? null : index)}
              >
                {expanded === index
                  ? "Close the possibilities −"
                  : "Other possibilities +"}
              </button>
            </div>
            {expanded === index && (
              <div className="rp-tree-alternatives">
                {alternatives.length ? (
                  alternatives.map((c) => (
                    <div key={c.id}>
                      <span className="rp-kicker">Another path</span>
                      <h4>{c.label}</h4>
                      <p>{c.detail}</p>
                      <small>
                        Would lead to:{" "}
                        {
                          dunkirkStory.scenes[
                            choose(dunkirkStory, snapshot, c.id).scene
                          ].title
                        }
                      </small>
                    </div>
                  ))
                ) : (
                  <p className="rp-small">
                    This moment had no alternative available on your route.
                    Earlier choices shaped what was possible.
                  </p>
                )}
                <button className="rp-button" onClick={() => onReplay(index)}>
                  Replay from this moment <span>↗</span>
                </button>
                <small>
                  Replaces progress after this point. Your earlier decisions and
                  discoveries are kept.
                </small>
              </div>
            )}
          </article>
        );
      })}
    </section>
  );
}
export function RoleplayDebrief() {
  const { progress, run, save, ready, stored } = useRoleplay();
  const router = useRouter();
  const [tab, setTab] = useState("Your route"),
    [spoilers, setSpoilers] = useState(false),
    [reset, setReset] = useState(false);
  const scene = dunkirkStory.scenes[run.scene];
  function replayFrom(count: number) {
    save(rewind(dunkirkStory, progress, count));
    router.push("/roleplay/dunkirk/play");
  }
  function download() {
    const entries = progress.decisions
      .map((d) => {
        const s = dunkirkStory.scenes[d.scene],
          c = s.choices.find((c) => c.id === d.choice)!;
        return `### ${s.title} — ${s.date}\n${c.label}\n\n${c.consequence}`;
      })
      .join("\n\n");
    const discoveries = run.visited
      .flatMap((id) =>
        (dunkirkStory.scenes[id].inspections ?? [])
          .filter((i) => progress.inspections.includes(`${id}:${i.id}`))
          .map((i) => `### ${i.label}\n${i.text}`),
      )
      .join("\n\n");
    const blob = new Blob(
      [
        `# The road to Dunkirk — My journal\n\nFictional role-play within a documented historical setting. Characters, decisions and outcomes are invented; images are AI-generated reconstructions.\n\n## My journey\n\n${entries}\n\n## Discoveries\n\n${discoveries || "No optional discoveries collected."}\n\n## My reflection\n\n${progress.reflection || "Not yet written."}\n\n## Outcome\n${scene.title}\n${scene.ending?.context ?? "Journey still in progress."}`,
      ],
      { type: "text/markdown;charset=utf-8" },
    );
    const url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = "educated-dunkirk-journal.md";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  if (!ready)
    return (
      <main className="rp-loading">
        <p>Opening your journal…</p>
      </main>
    );
  return (
    <main className="rp-page">
      <WorldNav current="roleplay" />
      <div className="rp-container">
        <Link href="/roleplay" className="rp-text-link">
          ← The experience collection
        </Link>
        <header className="rp-debrief-hero">
          <div>
            <p className="rp-kicker">
              {scene.ending ? "A life, reflected on" : "A pause along the way"}
            </p>
            <h1>{scene.ending ? scene.title : "Your journey, so far."}</h1>
            <p>
              {scene.ending?.tone ?? "The story will wait while you look back."}
            </p>
            <div className="rp-actions">
              {!scene.ending && (
                <Link href="/roleplay/dunkirk/play" className="rp-button">
                  Return to the scene ↗
                </Link>
              )}
              <button className="rp-text-link" onClick={download}>
                Download your journal ↓
              </button>
            </div>
          </div>
          <img src={roleplayImages[scene.image].src} alt={scene.alt} />
        </header>
        <div className="rp-debrief-note">
          <strong>A possibility, not a verdict.</strong>
          <p>
            {scene.ending?.context ??
              "This is your route through an authored simulation. These choices do not reveal what a real soldier would inevitably have done."}{" "}
            There is no best ending, personality score or moral ranking.
          </p>
        </div>
        <nav className="rp-debrief-tabs" aria-label="Review your experience">
          {["Your route", "People", "Journal", "Map & timeline"].map(
            (label) => (
              <button
                key={label}
                aria-current={tab === label ? "page" : undefined}
                onClick={() => setTab(label)}
              >
                {label}
              </button>
            ),
          )}
        </nav>
        {tab === "Your route" && (
          <>
            <div className="rp-section-heading">
              <div>
                <p className="rp-kicker">The choices that brought you here</p>
                <h2>Follow the thread.</h2>
              </div>
              <p>
                Open a moment to see its alternatives.
                <br />
                Replay from there to try another route.
              </p>
            </div>
            <RoleplayDecisionTree progress={progress} onReplay={replayFrom} />
            <section className="rp-other-endings">
              <button
                className="rp-text-link"
                onClick={() => setSpoilers(!spoilers)}
                aria-expanded={spoilers}
              >
                {spoilers ? "Hide" : "Explore"} the other endings{" "}
                {spoilers ? "−" : "+"} <small>Contains story spoilers</small>
              </button>
              {spoilers && (
                <div className="rp-ending-grid">
                  {Object.values(dunkirkStory.scenes)
                    .filter((s) => s.ending)
                    .map((s) => (
                      <article key={s.id}>
                        <img
                          src={roleplayImages[s.image].src}
                          alt={s.alt}
                          loading="lazy"
                        />
                        <span className="rp-kicker">
                          {s.id === scene.id
                            ? "Your outcome"
                            : "Another possible life"}
                        </span>
                        <h3>{s.title}</h3>
                        <p>{s.ending!.tone}</p>
                        <small>{s.ending!.context}</small>
                      </article>
                    ))}
                </div>
              )}
            </section>
          </>
        )}
        {tab === "People" && <PeopleContent run={run} />}
        {tab === "Journal" && <JournalContent run={run} progress={progress} />}
        {tab === "Map & timeline" && <HistoricalMap run={run} />}
        <section className="rp-reflection">
          <div>
            <p className="rp-kicker">One thought to keep</p>
            <h2>
              {scene.ending?.question ??
                "What are you carrying into the next decision?"}
            </h2>
            <p>
              Write for yourself. Your reflection stays in this browser and can
              be downloaded with the journal.
            </p>
          </div>
          <div>
            <label htmlFor="rp-reflection">Your reflection</label>
            <textarea
              id="rp-reflection"
              value={progress.reflection}
              maxLength={2000}
              onChange={(e) =>
                save((previous) => ({
                  ...previous,
                  reflection: e.target.value,
                }))
              }
              placeholder="The moment I keep thinking about…"
              rows={6}
            />
            <small>
              {stored
                ? "Saved on this browser"
                : "Storage unavailable · download to keep a copy"}{" "}
              · {progress.reflection.length}/2000
            </small>
          </div>
        </section>
        <section className="rp-follow-on">
          <div>
            <span className="rp-kicker">Keep exploring</span>
            <h2>History is larger than this life.</h2>
          </div>
          <Link href="/events/life-in-the-blitz">
            A civilian view of World War II ↗
          </Link>
          <Link href="/discover">Explore time & place ↗</Link>
          <Link href="/learn/blitz">A short WWII learning activity ↗</Link>
        </section>
        <HistoricalSources />
        <footer className="rp-debrief-footer">
          <button className="rp-text-link" onClick={() => setReset(true)}>
            Begin a completely new journey ↗
          </button>
          <Link href="/events">Back to Events ↗</Link>
        </footer>
        {reset && (
          <RoleplayDialog
            title="A new beginning?"
            close={() => setReset(false)}
          >
            <div className="rp-inspection">
              <p>
                This replaces Daniel’s saved route and reflection on this
                browser. Download your journal first if you would like to keep
                it.
              </p>
              <button
                className="rp-button"
                onClick={() => {
                  save(emptyProgress(dunkirkStory));
                  router.push("/roleplay/dunkirk");
                }}
              >
                Start again →
              </button>
              <button className="rp-text-link" onClick={() => setReset(false)}>
                Keep my current journey
              </button>
            </div>
          </RoleplayDialog>
        )}
      </div>
    </main>
  );
}
