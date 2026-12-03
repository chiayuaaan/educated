"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { activityId, type LearningTopic } from "@/content/learning";
import { evaluateQuiz, topicAccessible } from "@/lib/learning";
import { useLearning } from "./LearningProvider";
import { WorldNav } from "./WorldNav";
import { RewardIcon } from "./LearningArt";
import { RewardGate } from "./RewardGate";
import { usePractice } from "./PracticeProvider";
import { makeMistakeDeck } from "@/lib/practice";
import { explanationLink } from "@/lib/learning-links";
type Phase = "choose" | "quiz" | "cards" | "result";
export function LearningActivity({ topic }: { topic: LearningTopic }) {
  const { state, ready, complete } = useLearning();
  const practice = usePractice();
  const [phase, setPhase] = useState<Phase>("choose"),
    [kind, setKind] = useState<"quiz" | "cards">("quiz"),
    [step, setStep] = useState(0),
    [answers, setAnswers] = useState<number[]>([]),
    [choice, setChoice] = useState<number | null>(null),
    [checked, setChecked] = useState(false),
    [queue, setQueue] = useState(topic.cards.map((c) => c.id)),
    [mastered, setMastered] = useState<string[]>([]),
    [flipped, setFlipped] = useState(false),
    [again, setAgain] = useState(0),
    [earned, setEarned] = useState(0),
    [error, setError] = useState("");
  const title = useRef<HTMLHeadingElement>(null),
    focus = useRef(false);
  useEffect(() => {
    if (focus.current) {
      title.current?.focus();
      focus.current = false;
    }
  }, [phase, step, queue.length, queue[0]]);
  function start(mode: "quiz" | "cards") {
    focus.current = true;
    setKind(mode);
    setPhase(mode);
    setStep(0);
    setAnswers([]);
    setChoice(null);
    setChecked(false);
    setQueue(topic.cards.map((c) => c.id));
    setMastered([]);
    setFlipped(false);
    setAgain(0);
    setEarned(0);
    setError("");
  }
  function finish(mode: "quiz" | "cards", payload: unknown) {
    if (mode === "quiz" && Array.isArray(payload)) {
      const deck = makeMistakeDeck(topic.id, payload);
      if (deck) practice.save(deck);
    }
    const result = complete(topic.id, mode, payload);
    setEarned(result.earned);
    if (
      !result.ok &&
      (mode === "cards" || evaluateQuiz(topic.id, payload)?.passed)
    )
      setError(
        "Your progress could not be recorded. Visit the topic, then try again.",
      );
    focus.current = true;
    setPhase("result");
  }
  function quizNext() {
    if (choice === null) return;
    const next = [...answers, choice];
    if (!checked) {
      setChecked(true);
      return;
    }
    setAnswers(next);
    setChoice(null);
    setChecked(false);
    focus.current = true;
    if (step < 2) setStep(step + 1);
    else finish("quiz", next);
  }
  function remember(gotIt: boolean) {
    const id = queue[0];
    if (!id) return;
    const next = gotIt ? queue.slice(1) : [...queue.slice(1), id],
      newMastered = gotIt ? [...mastered, id] : mastered;
    setQueue(next);
    setMastered(newMastered);
    setFlipped(false);
    focus.current = true;
    if (!gotIt) setAgain((n) => n + 1);
    if (!next.length) finish("cards", newMastered);
  }
  const question = topic.questions[step],
    card = topic.cards.find((c) => c.id === queue[0]),
    evaluation = evaluateQuiz(topic.id, answers),
    passed = kind === "cards" || evaluation?.passed,
    progress =
      kind === "quiz"
        ? phase === "result"
          ? 3
          : answers.length
        : mastered.length;
  if (topic.reward && !topicAccessible(state, topic.id))
    return (
      <RewardGate id={topic.reward}>
        <span />
      </RewardGate>
    );
  return (
    <main className={`learn-shell learn-tone--${topic.color}`}>
      <WorldNav inline current="learn" />
      <div className="learn-activity-container">
        <Link className="learn-text-link" href="/learn">
          ← Learning playground
        </Link>
        <div className="learn-activity-heading">
          <span className="learn-eyebrow">
            {topic.category} / A LITTLE REINFORCEMENT
          </span>
          <h1>{topic.title}</h1>
          <a href={topic.source.href} target="_blank" rel="noreferrer">
            Check the source ↗
          </a>
        </div>
        {!ready ? (
          <p role="status">Opening your progress…</p>
        ) : !state.explored.includes(topic.id) ? (
          <section className="learn-before">
            <RewardIcon kind="compass" />
            <h2>Meet the topic first.</h2>
            <p>
              Take a look around, then come back for a quick quiz or a few
              flashcards.
            </p>
            <Link className="learn-button" href={topic.href}>
              Explore {topic.title} ↗
            </Link>
          </section>
        ) : phase === "choose" ? (
          <section className="learn-choose">
            <div>
              <p className="learn-eyebrow">YOUR NEXT MOVE</p>
              <h2 ref={title} tabIndex={-1}>
                Make it stick.
              </h2>
              <p>
                Test what you noticed, or give your memory a little workout.
                There is no timer.
              </p>
              <Link className="learn-text-link" href={topic.href}>
                Revisit the topic ↗
              </Link>
            </div>
            <div className="learn-mode-grid">
              {(["quiz", "cards"] as const).map((mode) => {
                const done = state.completions.find(
                  (c) => c.id === activityId(topic.id, mode),
                );
                return (
                  <button
                    key={mode}
                    onClick={() => start(mode)}
                    className={`learn-mode learn-mode--${mode}`}
                  >
                    <RewardIcon kind={mode === "quiz" ? "spark" : "cards"} />
                    <span className="learn-eyebrow">
                      {done
                        ? "COMPLETED · PRACTISE AGAIN"
                        : `${mode === "quiz" ? 15 : 10} DIAMONDS ON FIRST COMPLETION`}
                    </span>
                    <h3>
                      {mode === "quiz" ? "A quick quiz" : "Flip a few cards"}
                    </h3>
                    <p>
                      {mode === "quiz"
                        ? "3 questions. Helpful explanations. Get at least 2 right to complete."
                        : "3 cards. Recall, reveal, then keep the tricky ones in the deck."}
                    </p>
                    <strong>{done ? "Practise again" : "Let’s play"} ↗</strong>
                  </button>
                );
              })}
            </div>
          </section>
        ) : phase === "result" ? (
          <section className="learn-activity-result">
            <div className={`learn-result-seal ${passed ? "" : "is-retry"}`}>
              <RewardIcon kind={passed ? "star" : "spark"} />
            </div>
            <p className="learn-eyebrow">
              {kind === "quiz" ? "QUIZ FINISHED" : "DECK COMPLETE"}
            </p>
            <h2 ref={title} tabIndex={-1}>
              {passed ? "That’s one to keep." : "A little more practice?"}
            </h2>
            <p>
              {kind === "quiz"
                ? `${evaluation?.score ?? 0} / 3 correct. ${passed ? "You completed this quiz." : "You need 2 correct answers. Revisit the explanations and try again."}`
                : `3 / 3 cards remembered. ${again ? `${again} extra review${again === 1 ? "" : "s"} helped you get there.` : "A clean sweep through the deck."}`}
            </p>
            <div className="learn-earned">
              <RewardIcon />
              <strong>{earned ? `+${earned}` : passed ? "✓" : "0"}</strong>
              <span>
                {earned
                  ? "diamonds earned"
                  : passed
                    ? "Practice complete · reward already collected"
                    : "No diamonds spent. You can try again."}
              </span>
            </div>
            {error && <p role="alert">{error}</p>}
            {kind === "quiz" && (
              <div className="learn-answer-review">
                {topic.questions.map((q, i) => (
                  <details key={q.prompt}>
                    <summary>
                      <span>{evaluation?.correct[i] ? "✓" : "↻"}</span>
                      {q.prompt}
                    </summary>
                    <p>
                      <strong>Answer: {q.options[q.answer]}</strong>
                    </p>
                    <p>{q.explanation}</p>
                    {!evaluation?.correct[i] && (
                      <div className="revision-remediation">
                        <Link href={topic.href}>
                          Revisit this learning environment
                        </Link>
                        <Link href={explanationLink(topic, q.prompt)}>
                          {["curie", "wave", "blitz"].includes(topic.id)
                            ? "Ask the guide to explain"
                            : "Read the topic record"}
                        </Link>
                      </div>
                    )}
                  </details>
                ))}
              </div>
            )}
            <div className="learn-result-links">
              {kind === "quiz" && evaluation && evaluation.score < 3 && (
                <Link
                  className="learn-button is-light"
                  href={`/learn/review?deck=quiz-${topic.id}`}
                >
                  Practise the questions I missed
                </Link>
              )}
              <button
                className="learn-button"
                onClick={() => (passed ? setPhase("choose") : start(kind))}
              >
                {passed ? "Choose another activity" : "Try again"} ↗
              </button>
              <Link className="learn-button is-light" href="/collection">
                See badges & unlocks ↗
              </Link>
            </div>
            <p className="learn-privacy">
              Rewards are earned once per activity. Your best quiz score is
              kept.
            </p>
          </section>
        ) : (
          <section className="learn-play">
            <div className="learn-play-progress">
              <span>
                {kind === "quiz"
                  ? `QUESTION ${step + 1} OF 3`
                  : `${mastered.length} OF 3 REMEMBERED`}
              </span>
              <div
                role="progressbar"
                aria-label="Activity progress"
                aria-valuemin={0}
                aria-valuemax={3}
                aria-valuenow={progress}
              >
                <i style={{ width: `${(progress / 3) * 100}%` }} />
              </div>
              <span>{Math.round((progress / 3) * 100)}%</span>
            </div>
            {kind === "quiz" ? (
              <>
                <h2 ref={title} tabIndex={-1}>
                  {question.prompt}
                </h2>
                <fieldset disabled={checked}>
                  <legend className="sr-only">Choose one answer</legend>
                  {question.options.map((option, i) => (
                    <label
                      key={option}
                      className={`${choice === i ? "is-selected" : ""} ${checked && question.answer === i ? "is-answer" : ""} ${checked && choice === i && i !== question.answer ? "is-missed" : ""}`}
                    >
                      <input
                        type="radio"
                        name="learning-answer"
                        checked={choice === i}
                        onChange={() => setChoice(i)}
                      />
                      <span>{String.fromCharCode(65 + i)}</span>
                      {option}
                      <b aria-hidden="true">
                        {checked && i === question.answer ? "✓" : ""}
                      </b>
                    </label>
                  ))}
                </fieldset>
                {checked && (
                  <div
                    role="status"
                    aria-label="Answer feedback"
                    className="learn-feedback"
                  >
                    <strong>
                      {choice === question.answer
                        ? "Exactly."
                        : "Not quite—here’s the connection."}
                    </strong>
                    <p>{question.explanation}</p>
                    {choice !== question.answer && (
                      <div className="revision-remediation">
                        <Link href={topic.href}>Revisit the topic</Link>
                        <Link href={explanationLink(topic, question.prompt)}>
                          Explore this explanation
                        </Link>
                      </div>
                    )}
                  </div>
                )}
                <button
                  className="learn-button"
                  disabled={choice === null}
                  onClick={quizNext}
                >
                  {checked
                    ? step === 2
                      ? "See my result"
                      : "Next question"
                    : "Check my answer"}{" "}
                  ↗
                </button>
              </>
            ) : card ? (
              <>
                <p className="learn-eyebrow">
                  {flipped ? "THE CONNECTION" : "RECALL BEFORE YOU REVEAL"}
                </p>
                <button
                  className={`learn-flashcard ${flipped ? "is-flipped" : ""}`}
                  onClick={() => setFlipped((v) => !v)}
                  aria-label={flipped ? "Show question" : "Reveal answer"}
                >
                  <RewardIcon kind={flipped ? "spark" : "cards"} />
                  <h2 ref={title} tabIndex={-1}>
                    {flipped ? card.back : card.front}
                  </h2>
                  <span>
                    {flipped
                      ? "ANSWER · TAP TO SEE THE QUESTION"
                      : "TAP TO FLIP ↻"}
                  </span>
                </button>
                {flipped ? (
                  <div className="learn-recall-actions">
                    <button
                      className="learn-button is-light"
                      onClick={() => remember(false)}
                    >
                      Review again ↻
                    </button>
                    <button
                      className="learn-button"
                      onClick={() => remember(true)}
                    >
                      I remembered ✓
                    </button>
                  </div>
                ) : (
                  <p className="learn-privacy">
                    Think of your answer first. After revealing it, decide
                    whether to keep this card in the deck.
                  </p>
                )}
                <span className="sr-only" role="status">
                  {mastered.length} of 3 remembered. {queue.length} cards left
                  in the review queue.
                </span>
              </>
            ) : null}
            <button
              className="learn-text-link"
              onClick={() => setPhase("choose")}
            >
              Leave activity
            </button>
          </section>
        )}
      </div>
    </main>
  );
}
