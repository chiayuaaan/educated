"use client";
import { useRef, useState, useEffect, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import {
  personalityAxes,
  personalityChoices,
  personalityProfiles,
  personalityQuestions,
} from "@/content/personality";
import { getDiscussionParticipant } from "@/content/discussion";
import { emptyPersonalityDraft, scorePersonality } from "@/lib/personality";
import { usePersonality } from "./PersonalityProvider";
import {
  PersonalityHeader,
  PersonalityPortrait,
  MatchMark,
} from "./PersonalityVisuals";

export function PersonalityQuiz() {
  const { ready, draft, setDraft, setBins } = usePersonality();
  const router = useRouter();
  const [error, setError] = useState("");
  const [finishing, setFinishing] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const focusQuestion = useRef(false);
  const completed = draft.answers.filter((answer) => answer !== null).length;
  const progress = Math.round((completed / personalityQuestions.length) * 100);
  const question = personalityQuestions[draft.step];
  const axis = personalityAxes.find((a) => a.id === question.axis)!;
  useEffect(() => {
    if (focusQuestion.current) {
      title.current?.focus();
      focusQuestion.current = false;
    }
  }, [draft.step, draft.started]);
  function start(reset = false) {
    focusQuestion.current = true;
    setError("");
    if (reset) {
      setDraft({ ...emptyPersonalityDraft(), started: true });
      setBins(null);
    } else setDraft((d) => ({ ...d, started: true }));
  }
  function next() {
    if (draft.answers[draft.step] === null || finishing) return;
    if (draft.step < personalityQuestions.length - 1) {
      focusQuestion.current = true;
      setDraft((d) => ({ ...d, step: d.step + 1 }));
    } else {
      const bins = scorePersonality(draft.answers);
      if (!bins) {
        setError("Answer all 16 questions to see your match.");
        return;
      }
      setBins(bins);
      setFinishing(true);
      router.push("/personality/results");
    }
  }
  if (!ready)
    return (
      <main className="match-shell">
        <PersonalityHeader />
        <div className="match-loading" role="status">
          <MatchMark />
          Getting your quiz ready…
        </div>
      </main>
    );
  return (
    <main className="match-shell">
      <PersonalityHeader />
      {!draft.started ? (
        <>
          <section className="match-intro">
            <div className="match-intro__copy">
              <p className="match-kicker">
                <span /> A LITTLE SELF-DISCOVERY
              </p>
              <h1>
                Who’s your
                <br />
                <span>notable-person</span>
                <br />
                match?
              </h1>
              <p className="match-intro__description">
                The way you think, create and connect has a story. Find a
                familiar spark in one of history’s remarkable minds.
              </p>
              <div className="match-intro__facts">
                <span>
                  <strong>16</strong> questions
                </span>
                <span>
                  <strong>4</strong> personality angles
                </span>
                <span>
                  <strong>~3</strong> minutes
                </span>
              </div>
              <button className="match-primary" onClick={() => start()}>
                {completed ? "Continue my quiz" : "Find my match"}
                <span>↗</span>
              </button>
              {completed > 0 && (
                <button
                  className="match-text-button"
                  onClick={() => start(true)}
                >
                  Start a fresh quiz instead
                </button>
              )}
              <p className="match-small-note">
                No right answers. No sign-up. Just a new way into history.
              </p>
            </div>
            <div
              className="match-intro__cast"
              aria-label="Eight possible notable-person matches"
            >
              <span className="match-cast-note">
                DIFFERENT MINDS. A FEW FAMILIAR TRAITS.
              </span>
              {personalityProfiles.map((profile, i) => (
                <div
                  className={`match-cast-person match-tone--${profile.color}`}
                  key={profile.id}
                  style={
                    {
                      "--cast-angle": `${[-8, 7, -4, 6, 5, -6, 8, -3][i]}deg`,
                    } as CSSProperties
                  }
                >
                  <PersonalityPortrait id={profile.id} />
                  <span>{getDiscussionParticipant(profile.id)!.name}</span>
                </div>
              ))}
              <span className="match-cast-spark">
                <MatchMark />
              </span>
            </div>
          </section>
          <footer className="match-disclaimer">
            A playful learning-style quiz—not an official MBTI test or a
            psychological assessment.
          </footer>
        </>
      ) : (
        <>
          <section className="match-progress" aria-label="Quiz progress">
            <div>
              <span>YOUR MATCH IS TAKING SHAPE</span>
              <strong>
                {completed} / {personalityQuestions.length} answered{" "}
                <b>{progress}%</b>
              </strong>
            </div>
            <div
              className="match-progress__track"
              role="progressbar"
              aria-label="Personality quiz completion"
              aria-valuemin={0}
              aria-valuemax={personalityQuestions.length}
              aria-valuenow={completed}
              aria-valuetext={`${completed} of ${personalityQuestions.length} answered, ${progress}%`}
            >
              <span style={{ width: `${progress}%` }} />
            </div>
          </section>
          <div
            className={`match-question-layout ${finishing ? "is-finishing" : ""}`}
          >
            <aside
              className="match-question-aside"
              aria-label="Your four angles"
            >
              <p className="match-kicker">
                A LITTLE MORE YOU,
                <br />
                ONE ANSWER AT A TIME.
              </p>
              <div className="match-axis-list">
                {personalityAxes.map((a, i) => {
                  const done = personalityQuestions.filter(
                    (q, index) =>
                      q.axis === a.id && draft.answers[index] !== null,
                  ).length;
                  return (
                    <div
                      key={a.id}
                      className={question.axis === a.id ? "is-current" : ""}
                      style={
                        {
                          "--axis-color": a.color,
                          "--axis-pale": a.pale,
                        } as CSSProperties
                      }
                    >
                      <span className="match-axis-icon">
                        <MatchMark
                          kind={
                            (["spark", "voice", "steps", "orbit"] as const)[i]
                          }
                        />
                      </span>
                      <span>
                        {a.name}
                        <small>{done} of 4 answered</small>
                      </span>
                    </div>
                  );
                })}
              </div>
              <p className="match-small-note">
                Go with what feels most like you. You can go back and change any
                answer.
              </p>
            </aside>
            <section className="match-question" key={question.id}>
              <div className="match-question__meta">
                <span>
                  QUESTION {String(draft.step + 1).padStart(2, "0")} <i>/ 16</i>
                </span>
                <span>{axis.name}</span>
              </div>
              <h1 ref={title} tabIndex={-1} id="match-question-title">
                {question.statement}
              </h1>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  next();
                }}
              >
                <fieldset
                  disabled={finishing}
                  aria-labelledby="match-question-title"
                >
                  <legend className="sr-only">
                    How much is this like you?
                  </legend>
                  {personalityChoices.map((choice, i) => (
                    <label
                      className={`match-answer ${draft.answers[draft.step] === choice.value ? "is-selected" : ""}`}
                      key={choice.value}
                    >
                      <input
                        type="radio"
                        name={question.id}
                        value={choice.value}
                        checked={draft.answers[draft.step] === choice.value}
                        onChange={() => {
                          setError("");
                          setDraft((d) => ({
                            ...d,
                            answers: d.answers.map((a, index) =>
                              index === d.step ? choice.value : a,
                            ),
                          }));
                        }}
                      />
                      <span className="match-answer__number" aria-hidden="true">
                        0{i + 1}
                      </span>
                      <span>{choice.label}</span>
                      <span className="match-answer__check" aria-hidden="true">
                        {draft.answers[draft.step] === choice.value ? "✓" : ""}
                      </span>
                    </label>
                  ))}
                </fieldset>
                <p className="match-error" role="status">
                  {error}
                </p>
                <div className="match-question__actions">
                  <button
                    className="match-text-button"
                    type="button"
                    disabled={draft.step === 0 || finishing}
                    onClick={() => {
                      focusQuestion.current = true;
                      setDraft((d) => ({ ...d, step: d.step - 1 }));
                    }}
                  >
                    ← Previous
                  </button>
                  <button
                    className="match-primary"
                    type="submit"
                    disabled={draft.answers[draft.step] === null || finishing}
                  >
                    {finishing
                      ? "Opening your result…"
                      : draft.step === personalityQuestions.length - 1
                        ? "Reveal my match"
                        : "Next question"}
                    <span>↗</span>
                  </button>
                </div>
              </form>
              <p className="match-question__privacy">
                Saved in this tab only. No answers are sent to a server.
              </p>
            </section>
          </div>
        </>
      )}
    </main>
  );
}
