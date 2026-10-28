"use client";
import Link from "next/link";
import { NewtonMatchEntry } from "./UnlockEntries";
import { useRouter } from "next/navigation";
import { useState, type CSSProperties } from "react";
import { getDiscussionParticipant } from "@/content/discussion";
import {
  emptyPersonalityDraft,
  personalityMatch,
  personalitySharePath,
  type PersonalityBins,
} from "@/lib/personality";
import { usePersonality } from "./PersonalityProvider";
import {
  PersonalityHeader,
  PersonalityPortrait,
  MatchMark,
} from "./PersonalityVisuals";

export function PersonalityResults({
  sharedBins = null,
  invalidShared = false,
}: {
  sharedBins?: PersonalityBins | null;
  invalidShared?: boolean;
}) {
  const { ready, bins, setBins, setDraft } = usePersonality();
  const router = useRouter();
  const [shareOpen, setShareOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const [retaking, setRetaking] = useState(false);
  const resultBins = sharedBins ?? bins;
  if (!ready)
    return (
      <main className="match-shell">
        <PersonalityHeader result />
        <div className="match-loading" role="status">
          <MatchMark />
          Opening your match…
        </div>
      </main>
    );
  if (retaking)
    return (
      <main className="match-shell">
        <PersonalityHeader />
        <div className="match-loading" role="status">
          <MatchMark />
          Starting your new quiz…
        </div>
      </main>
    );
  if (invalidShared || !resultBins)
    return (
      <main className="match-shell">
        <PersonalityHeader result />
        <section className="match-empty">
          <MatchMark />
          <p className="match-kicker">YOUR STORY IS STILL OPEN</p>
          <h1>
            {invalidShared
              ? "This result link isn’t valid."
              : "Your match is waiting."}
          </h1>
          <p>
            {invalidShared
              ? "The link may be incomplete or use a different quiz version. You can take your own quiz instead."
              : "Answer the 16 questions first. Your result will appear here when you finish."}
          </p>
          <Link className="match-primary" href="/personality">
            Take the quiz <span>↗</span>
          </Link>
        </section>
      </main>
    );
  const result = personalityMatch(resultBins);
  const person = getDiscussionParticipant(result.profile.id)!;
  const isShared = sharedBins !== null;
  function retake() {
    setRetaking(true);
    setDraft({ ...emptyPersonalityDraft(), started: true });
    setBins(null);
    router.push("/personality");
  }
  function openShare() {
    setShareUrl(
      `${window.location.origin}${personalitySharePath(resultBins!)}`,
    );
    setCopyStatus("");
    setShareOpen((open) => !open);
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopyStatus("Result link copied.");
    } catch {
      setCopyStatus(
        "Copy the link from the field above. Your browser did not allow automatic copying.",
      );
    }
  }
  return (
    <main
      className={`match-shell match-results match-tone--${result.profile.color}`}
    >
      <PersonalityHeader result />
      <div className="match-result-complete">
        <span>
          {isShared
            ? "A SHARED MATCH POSTCARD"
            : "16 / 16 · YOUR QUIZ IS COMPLETE"}
        </span>
        <div aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
        <span>FOUR ANGLES. ONE NEW CONNECTION.</span>
      </div>
      <section className="match-result-hero">
        <div className="match-result-art">
          <span className="match-result-art__caption">A FAMILIAR SPARK</span>
          <span className="match-result-art__shape" aria-hidden="true" />
          <PersonalityPortrait id={person.id} />
          <span className="match-result-art__spark">
            <MatchMark />
          </span>
          <span className="match-result-art__badge">
            {result.profile.archetype}
          </span>
          <span className="match-result-art__years">
            {person.years} / {person.field}
          </span>
        </div>
        <div className="match-result-copy">
          <p className="match-kicker">
            {isShared
              ? "THIS QUIZ MATCHES WITH"
              : "YOUR CLOSEST LEARNING-STYLE MATCH"}
          </p>
          <h1>
            {person.name}
            <span>↗</span>
          </h1>
          <h2>{result.profile.archetype}</h2>
          {person.id === "isaac-newton" && <NewtonMatchEntry />}
          <p>{result.profile.summary}</p>
          <div className="match-result-tags">
            {result.breakdown
              .filter((a) => !a.balanced)
              .slice(0, 3)
              .map((axis) => (
                <span key={axis.id}>{axis.dominantLabel}</span>
              ))}
            {result.breakdown.every((a) => a.balanced) && (
              <span>A balanced mix</span>
            )}
          </div>
          {(result.balanced || result.closeCall) && (
            <p className="match-balanced-note">
              {result.balanced
                ? "Your answers were fairly balanced, so treat this as one interesting mind to explore—not a strong personality verdict."
                : `A close call: ${getDiscussionParticipant(result.others[0].id)!.name} was another nearby match in this quiz.`}
            </p>
          )}
          <div className="match-result-actions">
            <button
              className="match-primary"
              onClick={openShare}
              aria-expanded={shareOpen}
            >
              Share this result <span>↗</span>
            </button>
            <button className="match-text-button" onClick={retake}>
              {isShared ? "Find my own match" : "Retake the quiz"}
            </button>
          </div>
          {shareOpen && (
            <section className="match-share" aria-label="Share your match">
              <label htmlFor="match-share-link">Your result link</label>
              <div>
                <input
                  id="match-share-link"
                  readOnly
                  value={shareUrl}
                  onFocus={(event) => event.currentTarget.select()}
                />
                <button onClick={() => void copy()}>Copy link</button>
              </div>
              <p>
                A shared link contains these four trait scores, not your
                individual answers. Anyone with the link can see this result.
              </p>
              <p role="status">{copyStatus}</p>
            </section>
          )}
        </div>
      </section>
      <section
        className="match-breakdown"
        aria-labelledby="match-breakdown-title"
      >
        <div className="match-section-heading">
          <div>
            <p className="match-kicker">NOT A BOX. A MIX.</p>
            <h2 id="match-breakdown-title">
              Your personality, in four angles.
            </h2>
          </div>
          <p>
            Percentages describe the balance of answers in this quiz—not a
            diagnosis or the amount of a person you are.
          </p>
        </div>
        <div className="match-trait-grid">
          {result.breakdown.map((axis, i) => (
            <article
              key={axis.id}
              style={
                {
                  "--axis-color": axis.color,
                  "--axis-pale": axis.pale,
                } as CSSProperties
              }
            >
              <header>
                <span>0{i + 1}</span>
                <h3>{axis.name}</h3>
                <strong>{axis.dominantLabel}</strong>
              </header>
              <div className="match-trait-labels">
                <span>
                  <b>{axis.leftPercent}%</b> {axis.left}
                </span>
                <span>
                  {axis.right} <b>{axis.rightPercent}%</b>
                </span>
              </div>
              <div
                className="match-trait-bar"
                role="img"
                aria-label={`${axis.name}: ${axis.leftPercent}% ${axis.left}, ${axis.rightPercent}% ${axis.right}`}
              >
                <span style={{ width: `${axis.leftPercent}%` }} />
                <i style={{ left: `${axis.leftPercent}%` }} />
              </div>
              <p>{axis.insight}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="match-why" aria-labelledby="match-why-title">
        <div className="match-section-heading">
          <div>
            <p className="match-kicker">THE CONNECTION, EXPLAINED</p>
            <h2 id="match-why-title">Why this match fits.</h2>
          </div>
          <p>
            Parallels with public work, not a claim to know a historical
            person’s private personality.
          </p>
        </div>
        <div className="match-reason-grid">
          {result.reasons.map(({ axis, connection }, i) => (
            <article key={axis.id}>
              <span>0{i + 1}</span>
              <h3>
                {axis.balanced
                  ? `A balance in ${axis.name.toLowerCase()}`
                  : `Your ${axis.dominantLabel.toLowerCase()} side`}
              </h3>
              <p>
                {axis.insight} {connection}
              </p>
            </article>
          ))}
        </div>
        <div className="match-fact">
          <span>THE HISTORICAL CONNECTION</span>
          <p>{result.profile.fact}</p>
          <a href={result.profile.source.href} target="_blank" rel="noreferrer">
            Read the source ↗
          </a>
        </div>
      </section>
      <section className="match-next" aria-labelledby="match-next-title">
        <div className="match-section-heading">
          <div>
            <p className="match-kicker">MAKE IT MORE THAN A RESULT</p>
            <h2 id="match-next-title">Follow your curiosity.</h2>
          </div>
        </div>
        <div className="match-recommendations">
          {result.profile.recommendations.map((item) => (
            <Link href={item.href} key={item.href}>
              <span>{item.kind}</span>
              <h3>
                {item.label}
                <i>↗</i>
              </h3>
              <p>{item.detail}</p>
            </Link>
          ))}
        </div>
        <div className="match-tiny-challenge">
          <MatchMark kind="spark" />
          <div>
            <span className="match-kicker">A TINY CHALLENGE FOR TODAY</span>
            <p>{result.profile.challenge}</p>
          </div>
        </div>
      </section>
      <section className="match-other-minds">
        <h2>You contain more than one kind of curiosity.</h2>
        <p>Two other minds worth meeting:</p>
        <div>
          {result.others.map((profile) => (
            <article
              key={profile.id}
              className={`match-tone--${profile.color}`}
            >
              <PersonalityPortrait id={profile.id} />
              <div>
                <strong>{getDiscussionParticipant(profile.id)!.name}</strong>
                <span>{profile.archetype}</span>
              </div>
            </article>
          ))}
        </div>
      </section>
      <details className="match-method">
        <summary>How does this match work?</summary>
        <p>
          Four equally weighted angles use four questions each. Oppositely
          worded questions are reverse-scored. Each pair of percentages adds to
          100. We compare that answer pattern with eight editorial learning
          archetypes using the same four angles; ties use a stable alphabetical
          ID order. The nearest archetype is a starting point for learning, not
          a statistically validated personality finding.
        </p>
        <p>
          The historical people did not take this test. Their comparison
          profiles and archetype names were created for Educated? using themes
          in their public work. The result does not mean you share their entire
          lives, politics or beliefs. This is not an official MBTI test or a
          psychological assessment.
        </p>
        <p>
          Your individual answers stay in this browser tab. Sharing is optional
          and includes only the four score values. No account, AI call or
          server-side personality profile is created.
        </p>
      </details>
      <footer className="match-result-footer">
        <Link href="/people">← Explore the People rooms</Link>
        <span>STAY CURIOUS. STAY YOURSELF.</span>
        <button className="match-text-button" onClick={retake}>
          {isShared ? "Take the quiz ↗" : "Try again ↗"}
        </button>
      </footer>
    </main>
  );
}
