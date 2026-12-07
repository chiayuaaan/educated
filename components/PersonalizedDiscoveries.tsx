"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { getDiscussionParticipant } from "@/content/discussion";
import {
  getRecommendationEntry,
  recommendationCategories,
  recommendationInterests,
  type InterestId,
  type RecommendationCategory,
  type RecommendationEntry,
} from "@/content/recommendations";
import {
  nextLearningActivities,
  recommendationDestination,
  recommendDiscoveries,
  type RecommendedDiscovery,
} from "@/lib/recommendations";
import { useRecommendations } from "./RecommendationsProvider";
import { useLearning } from "./LearningProvider";
import { DiscussionPortrait } from "./DiscussionPortrait";
import { RewardIcon } from "./LearningArt";
import { WorldNav } from "./WorldNav";
import { LearningPaths } from "./LearningPaths";

function CuriosityDrawing() {
  return (
    <svg
      viewBox="0 0 420 235"
      fill="none"
      aria-hidden="true"
      className="fy-drawing"
    >
      <path
        d="M47 172q74 38 133 11t171-28"
        stroke="#c7becf"
        strokeWidth="1.7"
        strokeDasharray="4 7"
      />
      <g
        stroke="#35323c"
        strokeWidth="2.5"
        strokeLinejoin="round"
        strokeLinecap="round"
        transform="rotate(-8 110 112)"
      >
        <path d="m52 75 63 9 49-19 5 106-52 19-65-11Z" fill="#f6d5e2" />
        <path d="m51 69 63 13 49-23 1 105-49 20-64-13Z" fill="#fbfbfb" />
        <path d="m114 83 1 101M64 88l34 7m-34 8 34 7m-34 8 24 5m39-26 23-11m-23 28 23-11m-23 29 20-9" />
        <path d="m91 77 1 37 9-5 7 9V81" fill="#d5c4f2" />
      </g>
      <g
        stroke="#35323c"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="rotate(10 230 104)"
      >
        <path
          d="M216 43h30m-25 1v55l-34 62q-7 17 12 17h69q18 0 10-17l-36-62V44"
          fill="#fbfbfb"
        />
        <path
          d="m208 127-19 35q-5 12 10 12h68q12 0 6-12l-19-35q-13 7-24 0t-22 0Z"
          fill="#bce0e7"
        />
        <path d="M225 65v35l-10 20" />
        <circle cx="241" cy="150" r="5" fill="#edb4d0" />
        <circle cx="220" cy="159" r="3" fill="#bba2e6" />
      </g>
      <g
        stroke="#35323c"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="rotate(12 326 81)"
      >
        <path
          d="M310 98q-2-13-11-23-17-25 3-42 23-18 43 1 17 19-1 42-9 11-10 22Z"
          fill="#f9df7e"
        />
        <path d="m308 100 28 1-4 12h-20Zm5 15h15m-17-25 1-32 11 12 12-12-4 32M322 15V6m33 21 7-7m-72 5-7-7m-4 40h-10m96 0h9" />
      </g>
      <path
        d="m176 42 5 8 9 1-7 6 1 9-8-4-8 3 2-9-6-7 9 1Z"
        fill="#c6b0eb"
        stroke="#35323c"
        strokeWidth="1.7"
      />
      <circle cx="370" cy="162" r="4" fill="#edb4d0" />
      <circle cx="32" cy="128" r="3" fill="#bce0e7" />
    </svg>
  );
}
function MuseumDrawing() {
  return (
    <svg viewBox="0 0 240 155" fill="none" aria-hidden="true">
      <g
        stroke="#38333d"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m34 59 84-35 86 35-3 8H36Z" fill="#fbfbfb" />
        <path d="M118 25v-12h26l-5 7 5 7h-26M45 74h150M44 129h152M35 136h170v9H35Z" />
        {[52, 93, 134, 175].map((x) => (
          <g key={x}>
            <path d={`M${x} 79h12v45h-12Z`} fill="#fbfbfb" />
            <path d={`M${x - 3} 75h18m-18 52h18M${x + 6} 83v36`} />
          </g>
        ))}
        <path d="m109 43 9-5 10 5v11h-19Z" fill="currentColor" />
      </g>
    </svg>
  );
}
function DiscoveryArt({ entry }: { entry: RecommendationEntry }) {
  const person = entry.personId
    ? getDiscussionParticipant(entry.personId)
    : null;
  return (
    <div
      className={`fy-art fy-tone-${entry.tone} fy-art--${entry.category.toLowerCase()}`}
      aria-hidden="true"
    >
      {person ? (
        <div className="fy-person">
          <DiscussionPortrait person={person} decorative />
        </div>
      ) : entry.category === "Museums" ? (
        <MuseumDrawing />
      ) : entry.image ? (
        <img src={entry.image} alt="" loading="lazy" />
      ) : (
        <RewardIcon kind={entry.icon ?? "book"} />
      )}
      <span className="fy-art-label">
        {entry.category === "Museums"
          ? "BEYOND EDUCATED?"
          : entry.category === "Topics"
            ? "FOLLOW AN IDEA"
            : entry.category === "People"
              ? "A MIND TO MEET"
              : entry.category === "Artwork"
                ? "THE ORIGINAL WORK"
                : "STEP INSIDE"}
      </span>
    </div>
  );
}
function DiscoveryCard({
  result,
  onDismiss,
}: {
  result: RecommendedDiscovery;
  onDismiss: () => void;
}) {
  const { profile, toggleSaved, visit } = useRecommendations();
  const { entry, reason, href, locked } = result;
  const saved = profile.saved.includes(entry.id);
  return (
    <article className="fy-card">
      <div className="fy-card-top">
        <Link
          href={href}
          {...(entry.external
            ? { target: "_blank", rel: "noopener noreferrer" }
            : {})}
          onClick={() => {
            if (entry.external) visit(entry.id);
          }}
          aria-label={`Explore ${entry.title}${entry.external ? " (official website, new tab)" : ""}`}
          tabIndex={-1}
        >
          <DiscoveryArt entry={entry} />
        </Link>
        {locked && (
          <span className="fy-locked">
            <RewardIcon kind="key" />
            25 diamonds
          </span>
        )}
        <button
          className="fy-dismiss"
          onClick={onDismiss}
          aria-label={`Hide ${entry.title}`}
          title="Not for me"
        >
          ×
        </button>
      </div>
      <div className="fy-card-content">
        <p className="fy-card-kind">
          {entry.category} <span>· {entry.subtitle}</span>
        </p>
        <h3>
          <Link
            href={href}
            {...(entry.external
              ? { target: "_blank", rel: "noopener noreferrer" }
              : {})}
            onClick={() => {
              if (entry.external) visit(entry.id);
            }}
          >
            {entry.title}
            {entry.external && <span className="fy-external"> ↗</span>}
          </Link>
        </h3>
        <p className="fy-card-desc">{entry.description}</p>
        <p className="fy-reason">
          <span aria-hidden="true">↳</span>
          {reason}
        </p>
        <div className="fy-card-actions">
          <Link
            href={href}
            {...(entry.external
              ? { target: "_blank", rel: "noopener noreferrer" }
              : {})}
            onClick={() => {
              if (entry.external) visit(entry.id);
            }}
          >
            {locked ? "View bonus discovery" : entry.action}
            <span aria-hidden="true"> ↗</span>
            <span className="fy-sr">
              : {entry.title}
              {entry.external ? " (opens official website in a new tab)" : ""}
            </span>
          </Link>
          <button
            className={`fy-save ${saved ? "is-saved" : ""}`}
            onClick={() => toggleSaved(entry.id)}
            aria-label={`${saved ? "Unsave" : "Save"} ${entry.title}`}
            aria-pressed={saved}
            title={saved ? "Saved for later" : "Save for later"}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M6 4h12v17l-6-4-6 4Z"
                fill={saved ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>
    </article>
  );
}

export function PersonalizedDiscoveries() {
  const rec = useRecommendations(),
    { profile } = rec;
  const learning = useLearning();
  const [category, setCategory] = useState<RecommendationCategory | "All">(
      "All",
    ),
    [tab, setTab] = useState<"discover" | "saved">("discover"),
    [limit, setLimit] = useState(9);
  const [settings, setSettings] = useState(false),
    [confirmReset, setConfirmReset] = useState(false),
    [draft, setDraft] = useState<InterestId[]>([]),
    [notice, setNotice] = useState<{ text: string; hidden?: string } | null>(
      null,
    );
  const dialog = useRef<HTMLDialogElement>(null),
    tuneButton = useRef<HTMLButtonElement>(null);
  const results = useMemo(
    () =>
      recommendDiscoveries(profile, learning.state, {
        category: category === "All" ? undefined : category,
      }),
    [profile, learning.state, category],
  );
  const saved = profile.saved
    .map(getRecommendationEntry)
    .filter((e): e is RecommendationEntry => !!e)
    .filter((e) => category === "All" || e.category === category)
    .map((entry) => ({
      entry,
      reason: "Saved by you for another day",
      score: 0,
      ...recommendationDestination(entry, learning.state),
    }));
  const visible = (tab === "saved" ? saved : results).slice(0, limit);
  const nextActivities = nextLearningActivities(profile, learning.state);
  const recent = [...profile.visits].sort((a, b) => b.at - a.at).slice(0, 5);
  const personalized = !!(
    profile.interests.length ||
    profile.visits.length ||
    profile.activities.length
  );
  useEffect(() => {
    if (!settings) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.current?.showModal();
    return () => {
      document.body.style.overflow = overflow;
      tuneButton.current?.focus();
    };
  }, [settings]);
  function openSettings() {
    setDraft([...profile.interests]);
    setConfirmReset(false);
    setSettings(true);
  }
  function toggleInterest(id: InterestId, selection = profile.interests) {
    return selection.includes(id)
      ? selection.filter((i) => i !== id)
      : [...selection, id];
  }
  function changeCategory(value: RecommendationCategory | "All") {
    setCategory(value);
    setLimit(9);
  }
  function hide(id: string) {
    rec.dismiss(id);
    setNotice({
      text: `${getRecommendationEntry(id)!.title} hidden from your discoveries.`,
      hidden: id,
    });
  }
  return (
    <main className="fy-shell fy-gallery">
      <WorldNav inline current="for-you" />
      <div className="fy-container">
        <div className="fy-topline">
          <span>
            <i />
            YOUR LEARNING, YOUR WAY
          </span>
          <button ref={tuneButton} onClick={openSettings}>
            <RewardIcon kind="compass" />
            Tune your feed
          </button>
        </div>
        <section className="fy-hero">
          <div>
            <p className="fy-eyebrow">FOR YOU</p>
            <h1>
              Follow your
              <br />
              <span>curiosity.</span>
            </h1>
            <p>
              People to meet. Ideas to follow.
              <br className="fy-mobile-break" /> A next step that feels like
              you.
            </p>
          </div>
          <div className="fy-hero-drawing">
            <CuriosityDrawing />
            <span>No two learning journeys look the same.</span>
          </div>
        </section>
        <section className="fy-interests" aria-label="Your interests">
          <div>
            <h2>
              {profile.interests.length
                ? "Your interests"
                : "What catches your eye?"}
            </h2>
            <p>Pick a few. Your discoveries will follow.</p>
          </div>
          <div className="fy-interest-chips">
            {recommendationInterests.map((interest) => (
              <button
                key={interest.id}
                className={`fy-interest fy-tone-${interest.tone}`}
                aria-pressed={profile.interests.includes(interest.id)}
                disabled={!rec.ready}
                onClick={() => rec.setInterests(toggleInterest(interest.id))}
              >
                <RewardIcon kind={interest.icon} />
                {interest.label}
                <span aria-hidden="true">
                  {profile.interests.includes(interest.id) ? "✓" : "+"}
                </span>
              </button>
            ))}
          </div>
        </section>
        {!rec.storageAvailable && (
          <p className="fy-alert" role="status">
            Browser storage is unavailable. Your choices work now, but may be
            lost when you leave.
          </p>
        )}
        {!profile.tracking && (
          <p className="fy-alert">
            Activity personalisation is paused. Suggestions still use your
            chosen interests and previously saved activity.{" "}
            <button onClick={() => rec.setTracking(true)}>Resume</button>
          </p>
        )}
        {notice && (
          <div className="fy-notice" role="status">
            <span>{notice.text}</span>
            {notice.hidden && (
              <button
                onClick={() => {
                  rec.restore(notice.hidden);
                  setNotice(null);
                }}
              >
                Undo
              </button>
            )}
            <button
              aria-label="Dismiss notification"
              onClick={() => setNotice(null)}
            >
              ×
            </button>
          </div>
        )}
        <LearningPaths />
        <section className="fy-discoveries" aria-labelledby="fy-results-title">
          <div className="fy-section-head">
            <div>
              <p className="fy-eyebrow">
                {personalized
                  ? "CONNECTED TO YOUR CURIOSITY"
                  : "A FEW GOOD PLACES TO BEGIN"}
              </p>
              <h2 id="fy-results-title">
                {tab === "saved" ? "For another day." : "Your next discovery."}
              </h2>
            </div>
            <div
              className="fy-view-tabs"
              role="group"
              aria-label="Discovery view"
            >
              <button
                aria-pressed={tab === "discover"}
                onClick={() => {
                  setTab("discover");
                  setLimit(9);
                }}
              >
                Picked for you
              </button>
              <button
                aria-pressed={tab === "saved"}
                onClick={() => {
                  setTab("saved");
                  setLimit(9);
                }}
              >
                Saved <span>{profile.saved.length}</span>
              </button>
            </div>
          </div>
          <div className="fy-filter-row">
            <div
              className="fy-filters"
              role="group"
              aria-label="Filter discoveries"
            >
              {(["All", ...recommendationCategories] as const).map((c) => (
                <button
                  key={c}
                  aria-pressed={category === c}
                  onClick={() => changeCategory(c)}
                >
                  {c}
                </button>
              ))}
            </div>
            <span className="fy-live-state">
              {!rec.ready
                ? "Getting things ready…"
                : personalized
                  ? "Shaped by your interests & learning"
                  : "Choose an interest to make it yours"}
            </span>
          </div>
          {!rec.ready ? (
            <p className="fy-empty" role="status">
              Finding your next discovery…
            </p>
          ) : visible.length ? (
            <div className="fy-grid">
              {visible.map((result) => (
                <DiscoveryCard
                  key={result.entry.id}
                  result={result}
                  onDismiss={() => {
                    if (tab === "saved") {
                      rec.toggleSaved(result.entry.id);
                      setNotice({
                        text: `${result.entry.title} removed from saved discoveries.`,
                      });
                    } else hide(result.entry.id);
                  }}
                />
              ))}
            </div>
          ) : (
            <div className="fy-empty">
              <RewardIcon kind="book" />
              <h3>
                {tab === "saved"
                  ? "A little room for later."
                  : "A fresh start?"}
              </h3>
              <p>
                {tab === "saved"
                  ? "Tap the bookmark on a discovery to keep it here. Try another category if you have saved something elsewhere."
                  : "You’ve hidden the discoveries in this category. You can bring them back whenever you like."}
              </p>
              {tab === "saved" ? (
                <button
                  onClick={() => {
                    setTab("discover");
                    changeCategory("All");
                  }}
                >
                  Find a discovery ↗
                </button>
              ) : (
                <button onClick={() => rec.restore()}>
                  Restore hidden discoveries
                </button>
              )}
            </div>
          )}
          {(tab === "saved" ? saved.length : results.length) > limit && (
            <button className="fy-more" onClick={() => setLimit(limit + 9)}>
              A few more discoveries <span>↓</span>
            </button>
          )}
        </section>
        {!!nextActivities.length && (
          <section className="fy-next" aria-label="Continue your learning">
            <div>
              <p className="fy-eyebrow">MAKE IT STICK</p>
              <h2>
                A little practice
                <br />
                goes a long way.
              </h2>
              <p>Pick up an activity from a topic you explored.</p>
            </div>
            <div>
              {nextActivities.map((topic) => {
                const done = learning.state.completions.filter((c) =>
                  c.id.startsWith(`${topic.id}:`),
                ).length;
                return (
                  <Link key={topic.id} href={`/learn/${topic.id}`}>
                    <RewardIcon kind="cards" />
                    <span>
                      <strong>{topic.title}</strong>
                      <small>
                        {done}/2 activities complete · Quiz & flashcards
                      </small>
                    </span>
                    <span>↗</span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
        {!!recent.length && (
          <section className="fy-recent">
            <div>
              <h2>The threads you’ve followed</h2>
              <small>
                {profile.visits.length} discoveries explored ·{" "}
                {profile.activities.length} activities completed
              </small>
            </div>
            <div>
              {recent.map((v) => {
                const e = getRecommendationEntry(v.id)!;
                return (
                  <Link
                    key={v.id}
                    href={recommendationDestination(e, learning.state).href}
                    {...(e.external
                      ? { target: "_blank", rel: "noopener noreferrer" }
                      : {})}
                  >
                    {e.title} ↗
                  </Link>
                );
              })}
            </div>
          </section>
        )}
        <footer className="fy-footer">
          <span>
            <RewardIcon kind="eye" />
            Personalised here. Private to this browser.
          </span>
          <p>
            Uses the interests you choose, the pages you explore and the
            activities you finish. Your conversations stay out of it.
          </p>
          <button onClick={openSettings}>Your choices & privacy ↗</button>
        </footer>
      </div>
      {settings && (
        <dialog
          ref={dialog}
          className="fy-settings"
          aria-labelledby="fy-settings-title"
          onCancel={() => setSettings(false)}
          onClose={() => setSettings(false)}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSettings(false);
          }}
        >
          <div className="fy-settings-content">
            <header>
              <p className="fy-eyebrow">MAKE ROOM FOR YOUR CURIOSITY</p>
              <button
                aria-label="Close personalisation settings"
                onClick={() => setSettings(false)}
              >
                ×
              </button>
            </header>
            <h2 id="fy-settings-title">A little more you.</h2>
            <p>
              Choose subjects you enjoy. We use topic connections, not a
              personality or political profile.
            </p>
            <div className="fy-settings-interests">
              {recommendationInterests.map((i) => (
                <button
                  className={`fy-interest fy-tone-${i.tone}`}
                  aria-pressed={draft.includes(i.id)}
                  key={i.id}
                  onClick={() => setDraft(toggleInterest(i.id, draft))}
                >
                  <RewardIcon kind={i.icon} />
                  {i.label}
                  <span>{draft.includes(i.id) ? "✓" : "+"}</span>
                </button>
              ))}
            </div>
            <label className="fy-tracking">
              <span>
                <strong>Learn from my activity</strong>
                <small>
                  Use explored pages and completed quizzes or flashcards. Pause
                  any time.
                </small>
              </span>
              <input
                type="checkbox"
                checked={profile.tracking}
                onChange={(e) => rec.setTracking(e.target.checked)}
              />
            </label>
            <div className="fy-privacy">
              <strong>Only on this device</strong>
              <p>
                Saved in this browser, without an account or cloud sync. We
                don’t read your conversations to personalise this feed. Museum
                links open official external websites.
              </p>
            </div>
            <div className="fy-reset">
              <button
                onClick={() => {
                  rec.restore();
                  setNotice({ text: "Hidden discoveries restored." });
                }}
              >
                Restore hidden ({profile.dismissed.length})
              </button>
              <button onClick={() => setConfirmReset(true)}>
                Reset personalisation
              </button>
            </div>
            {confirmReset && (
              <div className="fy-reset-confirm" role="alert">
                <strong>Start fresh?</strong>
                <p>
                  This clears interests, saved discoveries and recommendation
                  activity. Your diamonds, badges, conversations and notes stay
                  safe.
                </p>
                <button
                  onClick={() => {
                    rec.reset();
                    setDraft([]);
                    setConfirmReset(false);
                    setNotice({
                      text: "Personalisation reset. Your learning progress has not changed.",
                    });
                  }}
                >
                  Yes, reset personalisation
                </button>
                <button onClick={() => setConfirmReset(false)}>
                  Cancel reset
                </button>
              </div>
            )}
            <button
              className="fy-primary"
              onClick={() => {
                rec.setInterests(draft);
                setSettings(false);
                setNotice({ text: "Your interests are updated." });
              }}
            >
              Keep exploring <span>↗</span>
            </button>
          </div>
        </dialog>
      )}
    </main>
  );
}
