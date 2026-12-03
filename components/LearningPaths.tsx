"use client";
import Link from "next/link";
import { useState } from "react";
import { learningPaths, type LearningPath } from "@/content/learning-paths";
import { pathDone } from "@/lib/practice";
import { usePractice } from "./PracticeProvider";
import { useLearning } from "./LearningProvider";
import { useRecommendations } from "./RecommendationsProvider";
import { WorldNav } from "./WorldNav";
import { LearningPathVisual } from "./LearningPathVisual";

export function LearningPaths() {
  const practice = usePractice(),
    learning = useLearning(),
    { profile } = useRecommendations();
  const [time, setTime] = useState(20);
  const paths = [...learningPaths]
    .filter((p) => p.steps.reduce((n, s) => n + s.minutes, 0) <= time)
    .sort(
      (a, b) =>
        b.interests.filter((i) => profile.interests.includes(i)).length -
        a.interests.filter((i) => profile.interests.includes(i)).length,
    );
  return (
    <section className="lp-section" aria-labelledby="learning-paths-title">
      <div className="lp-heading">
        <div>
          <p className="lp-eyebrow">A LITTLE DIRECTION</p>
          <h2 id="learning-paths-title">Follow a learning path.</h2>
          <p>
            A clear goal, a few connected stops, and a place to pick up again.
          </p>
        </div>
        <label>
          Time to explore
          <select value={time} onChange={(e) => setTime(+e.target.value)}>
            <option value={12}>Up to 12 minutes</option>
            <option value={15}>Up to 15 minutes</option>
            <option value={20}>Any length</option>
          </select>
        </label>
      </div>
      <div className="lp-grid">
        {paths.map((path) => {
          const done = pathDone(path.id, practice.state, learning.state),
            started = !!practice.state.paths[path.id]?.launched.length;
          const next = path.steps.find((s) => !done.includes(s.id));
          const interest = path.interests.find((i) =>
            profile.interests.includes(i),
          );
          return (
            <article key={path.id} className={`lp-card lp-tone-${path.tone}`}>
              <LearningPathVisual visual={path.visual} />
              <p className="lp-eyebrow">
                About {path.steps.reduce((n, s) => n + s.minutes, 0)} minutes ·{" "}
                {path.steps.length} stops
              </p>
              <h3>{path.title}</h3>
              <p>{path.goal}</p>
              <small>
                {interest
                  ? `Connected to your ${interest} interest`
                  : "A guided starting point"}
              </small>
              <progress
                aria-label={`${path.title} progress`}
                value={done.length}
                max={path.steps.length}
              />
              <p>
                {done.length}/{path.steps.length} complete
                {started && next ? ` · Next: ${next.title}` : ""}
              </p>
              <Link className="lp-button" href={`/for-you/path/${path.id}`}>
                {done.length === path.steps.length
                  ? "Revisit path"
                  : started
                    ? "Resume path"
                    : "Explore this path"}
              </Link>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export function LearningPathRoom({ path }: { path: LearningPath }) {
  const practice = usePractice(),
    learning = useLearning();
  const done = pathDone(path.id, practice.state, learning.state),
    next = path.steps.find((s) => !done.includes(s.id));
  return (
    <main className="lp-page lp-page--path">
      <WorldNav inline current="for-you" />
      <div className="lp-container">
        <Link className="lp-back" href="/for-you">
          Back to For you
        </Link>
        <div className="lp-path-layout">
          <header className="lp-path-hero">
            <p className="lp-eyebrow">YOUR GUIDED LEARNING PATH</p>
            <h1>{path.title}</h1>
            <p>{path.goal}</p>
            <dl className="lp-catalogue-meta">
              <div>
                <dt>Duration</dt>
                <dd>
                  About {path.steps.reduce((n, s) => n + s.minutes, 0)} minutes
                </dd>
              </div>
              <div>
                <dt>Format</dt>
                <dd>{path.steps.length} stops · self-paced</dd>
              </div>
            </dl>
            <progress
              aria-label="Learning path progress"
              max={path.steps.length}
              value={done.length}
            />
            <p role="status">
              {done.length === path.steps.length
                ? "Path complete. Take your next question with you."
                : `${done.length}/${path.steps.length} complete · Next: ${next?.title}`}
            </p>
            <LearningPathVisual visual={path.visual} />
          </header>
          <div className="lp-path-content">
            {(!practice.storageAvailable || !learning.storageAvailable) && (
              <p role="status">
                Storage is unavailable. Your progress works now but may not
                survive a reload.
              </p>
            )}
            <ol className="lp-step-list">
              {path.steps.map((step) => {
                const completed = done.includes(step.id),
                  launched = practice.state.paths[path.id]?.launched.includes(
                    step.id,
                  );
                return (
                  <li
                    key={step.id}
                    className={`${completed ? "is-done" : ""} ${next?.id === step.id ? "is-next" : ""}`}
                  >
                    <span className="lp-step-symbol" aria-hidden="true">
                      {completed ? "✓" : step.quiz ? "✦" : "○"}
                    </span>
                    <div>
                      <p className="lp-eyebrow">
                        {step.minutes} minutes ·{" "}
                        {completed
                          ? "Complete"
                          : step.quiz
                            ? "Knowledge check"
                            : "Explore & reflect"}
                      </p>
                      <h2>{step.title}</h2>
                      <p>{step.task}</p>
                      <div className="lp-actions">
                        <Link
                          className="lp-button"
                          href={step.href}
                          onClick={() => practice.step(path.id, step.id)}
                        >
                          {completed ? "Revisit" : "Open this stop"}
                        </Link>
                        {!step.quiz && !completed && (
                          <button
                            disabled={!practice.ready || !launched}
                            onClick={() =>
                              practice.step(path.id, step.id, true)
                            }
                          >
                            I explored this step
                          </button>
                        )}
                        {step.quiz && !completed && (
                          <span>Completes when the quiz is passed.</span>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
            <p className="lp-footnote">
              Exploration steps are self-marked; quizzes use your saved results.
              Opening a link alone does not complete a step. Progress stays on
              this device. Return here from For you at any time.
            </p>
            <Link href="/learn/review" className="lp-button">
              Open your revision shelf
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
