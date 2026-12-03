"use client";
import Link from "next/link";
import { learningBadges, learningTopics } from "@/content/learning";
import { badgeProgress, diamonds, topicAccessible } from "@/lib/learning";
import { useLearning } from "./LearningProvider";
import { WorldNav } from "./WorldNav";
import { RewardIcon, LearningImage } from "./LearningArt";
export function LearningTabs({
  active,
}: {
  active: "play" | "collection" | "notes";
}) {
  const { state, ready } = useLearning();
  return (
    <div className="learn-subnav">
      <nav aria-label="Your learning space">
        <Link href="/for-you">For you</Link>
        <Link href="/learn/review">Revision shelf</Link>
        <Link
          href="/learn"
          aria-current={active === "play" ? "page" : undefined}
        >
          Play & learn
        </Link>
        <Link
          href="/collection"
          aria-current={active === "collection" ? "page" : undefined}
        >
          Collection
        </Link>
        <Link
          href="/field-notes"
          aria-current={active === "notes" ? "page" : undefined}
        >
          Field notes
        </Link>
      </nav>
      <span
        className="learn-wallet"
        aria-label={`${diamonds(state)} diamonds available`}
      >
        <RewardIcon />
        {ready ? diamonds(state) : "—"}
        <small>diamonds</small>
      </span>
    </div>
  );
}
export function LearningHub() {
  const { state, ready, storageAvailable } = useLearning();
  const earnedBadges = learningBadges.filter((b) => {
    const p = badgeProgress(state, b.id);
    return p.current >= p.total;
  });
  return (
    <main className="learn-shell">
      <WorldNav inline current="learn" />
      <div className="learn-container">
        <LearningTabs active="play" />
        <section className="learn-hero">
          <div>
            <p className="learn-eyebrow">THE LEARNING PLAYGROUND</p>
            <h1>
              A little practice.
              <br />
              <span>A new discovery.</span>
            </h1>
            <p>
              Meet an idea. Put it to the test. Collect something worth keeping.
            </p>
            <div className="learn-hero__stats">
              <span>
                <strong>{state.completions.length}</strong> activities complete
              </span>
              <span>
                <strong>{earnedBadges.length}</strong> badges earned
              </span>
            </div>
            <a className="learn-button" href="#topic-trails">
              Find a topic <span>↘</span>
            </a>
          </div>
          <div className="learn-hero__drawing" aria-hidden="true">
            <div className="learn-ticket ticket-one">
              <RewardIcon kind="cards" />
              <span>
                ONE MORE
                <br />
                GOOD QUESTION.
              </span>
            </div>
            <div className="learn-ticket ticket-two">
              <RewardIcon kind="star" />
              <span>
                STAY
                <br />
                CURIOUS.
              </span>
            </div>
            <div className="learn-ticket ticket-three">
              <RewardIcon />
              <strong>25</strong>
              <span>
                A LITTLE LEARNING.
                <br />A NEW DOOR.
              </span>
            </div>
            <i>THINK. FLIP. DISCOVER.</i>
          </div>
        </section>
        <div className="learn-how">
          <span>
            <b>01</b> Explore a topic
          </span>
          <span>
            <b>02</b> Quiz + flashcards
          </span>
          <span>
            <b>03</b> Earn + unlock
          </span>
        </div>
        {!storageAvailable && (
          <p role="status" className="learn-alert">
            Storage is unavailable. You can play now, but progress may be lost
            when you leave.
          </p>
        )}
        <section id="topic-trails" className="learn-trails">
          <div className="learn-section-head">
            <div>
              <p className="learn-eyebrow">SMALL ACTIVITIES. LASTING IDEAS.</p>
              <h2>Choose your next trail.</h2>
            </div>
            <p>
              Three questions. Three cards.
              <br />
              Up to 25 diamonds per topic.
            </p>
          </div>
          <div className="learn-topic-grid">
            {learningTopics.map((topic, i) => {
              const accessible = topicAccessible(state, topic.id),
                explored = state.explored.includes(topic.id),
                done = state.completions.filter((c) =>
                  c.id.startsWith(`${topic.id}:`),
                ).length;
              return (
                <article
                  className={`learn-topic-card learn-tone--${topic.color} ${!accessible ? "is-locked" : ""}`}
                  key={topic.id}
                >
                  <div className="learn-topic-card__art">
                    <LearningImage
                      image={topic.image}
                      title={topic.title}
                      person={
                        topic.category === "People"
                          ? topic.id === "curie"
                            ? "marie-curie"
                            : "isaac-newton"
                          : undefined
                      }
                    />
                    <span className="learn-card-number">0{i + 1}</span>
                    <span className="learn-card-status">
                      {!accessible
                        ? "BONUS · LOCKED"
                        : done === 2
                          ? "COMPLETE ✓"
                          : explored
                            ? "READY TO PLAY"
                            : "START WITH A VISIT"}
                    </span>
                  </div>
                  <div className="learn-topic-card__copy">
                    <p className="learn-eyebrow">
                      {topic.category} /{" "}
                      {topic.reward ? "BONUS TRAIL" : "STARTER TRAIL"}
                    </p>
                    <h3>{topic.title}</h3>
                    <p>{topic.subtitle}</p>
                    {accessible ? (
                      <>
                        <div
                          className="learn-mini-progress"
                          aria-label={`${done} of 2 activities complete`}
                        >
                          <i className={done > 0 ? "is-done" : ""} />
                          <i className={done > 1 ? "is-done" : ""} />
                          <span>{done}/2 activities</span>
                        </div>
                        <Link
                          className="learn-card-link"
                          href={explored ? `/learn/${topic.id}` : topic.href}
                        >
                          {!ready
                            ? "Opening your trails…"
                            : explored
                              ? "Choose an activity"
                              : "Explore the topic first"}{" "}
                          <span>↗</span>
                        </Link>
                      </>
                    ) : (
                      <Link
                        className="learn-card-link"
                        href={`/collection?focus=${topic.reward}`}
                      >
                        <RewardIcon /> Unlock with 25 diamonds <span>↗</span>
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
        <section className="learn-bottom-banner">
          <RewardIcon kind="key" />
          <div>
            <h2>Curiosity opens doors.</h2>
            <p>
              Your badges stay yours. Spend your diamonds on a new person, event
              or artwork.
            </p>
          </div>
          <Link className="learn-button is-light" href="/collection">
            Open my collection ↗
          </Link>
        </section>
        <p className="learn-privacy">
          First completions earn 15 diamonds for a quiz and 10 for a flashcard
          deck. Repeat freely to practise; rewards are awarded once per
          activity. Saved on this device, not an account.
        </p>
      </div>
    </main>
  );
}
