"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { learningBadges, learningRewards } from "@/content/learning";
import { artworks } from "@/content/artworks";
import { historyEvents } from "@/content/events";
import { discussionParticipants } from "@/content/discussion";
import { badgeProgress, diamonds, rewardUnlocked } from "@/lib/learning";
import { useLearning } from "./LearningProvider";
import { LearningTabs } from "./LearningHub";
import { LearningImage, RewardIcon } from "./LearningArt";
import { WorldNav } from "./WorldNav";
type Item = {
  id: string;
  title: string;
  kind: string;
  image: string;
  href: string;
  person?: string;
  reward?: string;
  color: string;
  discussion?: boolean;
  contextOnly?: boolean;
};
export function LearningCollection({ focus }: { focus?: string }) {
  const { state, ready, purchase, storageAvailable } = useLearning();
  const [filter, setFilter] = useState("All"),
    [pending, setPending] = useState<string | null>(null),
    [message, setMessage] = useState("");
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (pending) modal.current?.showModal?.();
  }, [pending]);
  useEffect(() => {
    if (focus)
      document
        .getElementById(`reward-${focus}`)
        ?.scrollIntoView({ block: "center", behavior: "instant" });
  }, [focus]);
  const selected = learningRewards.find((r) => r.id === pending),
    balance = diamonds(state);
  const items: Item[] = [
    {
      id: "marie-curie",
      title: "Marie Curie",
      kind: "People",
      image: "/illustrations/curie-flat-v2.png",
      href: "/people/marie-curie",
      person: "marie-curie",
      color: "lilac",
    },
    {
      id: "donald-trump",
      title: "Donald Trump",
      kind: "People",
      image: "/illustrations/politicians-zine-v2.png",
      href: "/people/donald-trump",
      person: "donald-trump",
      color: "peach",
    },
    ...learningRewards.map((r) => ({
      id: r.id,
      title: r.title,
      kind: r.kind,
      image: r.image,
      href: r.href,
      person: "person" in r ? r.person : undefined,
      reward: r.id,
      color: r.color,
    })),
    ...discussionParticipants
      .filter(
        (p) => !["marie-curie", "donald-trump", "isaac-newton"].includes(p.id),
      )
      .map((p) => ({
        id: p.id,
        title: p.name,
        kind: "People",
        image: "/illustrations/discussion-seated-v1.webp",
        href: "/people?group=1",
        person: p.id,
        color: "lilac",
        discussion: true,
        contextOnly: p.contextOnly,
      })),
    ...historyEvents.map((e) => ({
      id: e.slug,
      title: `${e.title}: ${e.subtitle}`,
      kind: "Events",
      image: e.galleryImage,
      href: `/events/${e.slug}`,
      color: "peach",
    })),
    ...artworks
      .filter((a) => a.slug !== "wheat-field-with-cypresses")
      .map((a) => ({
        id: a.slug,
        title: a.title,
        kind: "Artwork",
        image: a.presentation.image,
        href: `/artwork/${a.slug}`,
        color: "yellow",
      })),
  ];
  const badges = learningBadges.filter((b) => {
    const p = badgeProgress(state, b.id);
    return p.current >= p.total;
  }).length;
  function unlock() {
    if (!selected) return;
    const error = purchase(selected.id);
    setMessage(
      error ||
        `${selected.title} unlocked. It is now available throughout Educated?.`,
    );
    if (!error) {
      modal.current?.close?.();
      setPending(null);
    }
  }
  return (
    <main className="learn-shell">
      <WorldNav inline current="collection" />
      <div className="learn-container">
        <LearningTabs active="collection" />
        <section className="learn-collection-heading">
          <div>
            <p className="learn-eyebrow">YOUR CABINET OF CURIOSITIES</p>
            <h1>
              Little wins.
              <br />
              <span>New worlds.</span>
            </h1>
            <p>
              Earn badges for what you learn. Use diamonds to open something
              new.
            </p>
          </div>
          <div className="learn-collection-tally">
            <RewardIcon kind="star" />
            <strong>
              {badges}
              <span>/{learningBadges.length}</span>
            </strong>
            <small>BADGES COLLECTED</small>
            <Link href="/learn">Earn more diamonds ↗</Link>
          </div>
        </section>
        {!storageAvailable && (
          <p role="status" className="learn-alert">
            Your browser is not saving progress. Unlocks work for this visit
            only.
          </p>
        )}
        <section className="learn-badges" aria-labelledby="badge-heading">
          <div className="learn-section-head">
            <h2 id="badge-heading">A badge for the journey.</h2>
            <p>Yours to keep. Never spent.</p>
          </div>
          <div className="learn-badge-grid">
            {learningBadges.map((b) => {
              const p = badgeProgress(state, b.id),
                unlocked = p.current >= p.total;
              return (
                <article
                  className={`learn-badge learn-tone--${b.color} ${unlocked ? "is-earned" : "is-locked"}`}
                  key={b.id}
                  aria-label={`${b.name}, ${unlocked ? "unlocked" : "locked"}`}
                >
                  <div className="learn-badge__seal">
                    <RewardIcon kind={b.icon} />
                    <span>{unlocked ? "✓" : "⌑"}</span>
                  </div>
                  <h3>{b.name}</h3>
                  <p>{b.detail}</p>
                  <small>
                    {unlocked ? "UNLOCKED" : `${p.current}/${p.total} · LOCKED`}
                  </small>
                </article>
              );
            })}
          </div>
        </section>
        <section className="learn-library" aria-labelledby="collection-heading">
          <div className="learn-section-head">
            <div>
              <p className="learn-eyebrow">PEOPLE. MOMENTS. ORIGINAL WORKS.</p>
              <h2 id="collection-heading">Your growing collection.</h2>
            </div>
            <p>
              Bonus discoveries cost 25 diamonds each.
              <br />
              Everything already in the site stays open.
            </p>
          </div>
          <div className="learn-filters" aria-label="Filter collection">
            {["All", "People", "Events", "Artwork", "Locked", "Unlocked"].map(
              (label) => (
                <button
                  key={label}
                  aria-pressed={filter === label}
                  onClick={() => setFilter(label)}
                >
                  {label}
                </button>
              ),
            )}
          </div>
          <p role="status" className="learn-collection-message">
            {message}
          </p>
          <div className="learn-collection-grid">
            {items
              .filter(
                (item) =>
                  filter === "All" ||
                  (filter === "Locked"
                    ? !!item.reward && !rewardUnlocked(state, item.reward)
                    : filter === "Unlocked"
                      ? !item.reward || rewardUnlocked(state, item.reward)
                      : item.kind === filter),
              )
              .map((item) => {
                const unlocked =
                    !item.reward || rewardUnlocked(state, item.reward),
                  cost = 25;
                return (
                  <article
                    id={item.reward ? `reward-${item.reward}` : undefined}
                    className={`learn-collectible learn-tone--${item.color} ${unlocked ? "is-owned" : "is-locked"} ${focus === item.id ? "is-focused" : ""}`}
                    key={item.id}
                  >
                    <div className="learn-collectible__art">
                      <LearningImage
                        image={item.image}
                        title={item.title}
                        person={item.person}
                      />
                      <span>
                        {item.contextOnly
                          ? "CRITICAL HISTORY ONLY"
                          : item.discussion
                          ? "GUEST · AVAILABLE"
                            : unlocked
                              ? "UNLOCKED ✓"
                              : "BONUS · LOCKED"}
                      </span>
                    </div>
                    <p className="learn-eyebrow">{item.kind}</p>
                    <h3>{item.title}</h3>
                    {unlocked ? (
                      <Link className="learn-card-link" href={item.href}>
                        {item.discussion
                          ? "Choose discussion guests"
                          : "Explore"}{" "}
                        <span>↗</span>
                      </Link>
                    ) : (
                      <>
                        <p className="learn-unlock-hint">
                          {balance >= cost
                            ? "Ready for a new discovery?"
                            : `${cost - balance} more diamonds to go.`}
                        </p>
                        <button
                          className="learn-card-link"
                          disabled={!ready || balance < cost}
                          onClick={() => {
                            setMessage("");
                            setPending(item.reward!);
                          }}
                          aria-label={`Unlock ${item.title} for ${cost} diamonds`}
                        >
                          <RewardIcon />
                          {cost} diamonds <span>↗</span>
                        </button>
                        {balance < cost && (
                          <Link className="learn-text-link" href="/learn">
                            Earn diamonds →
                          </Link>
                        )}
                      </>
                    )}
                  </article>
                );
              })}
          </div>
        </section>
        <p className="learn-privacy">
          Diamonds are earned through learning only. No purchases, chance
          rewards or real-money value. Your collection is saved in this browser
          on this device; it does not sync to an account.
        </p>
      </div>
      {selected && (
        <dialog
          ref={modal}
          className="learn-unlock-dialog"
          aria-labelledby="unlock-title"
          onCancel={() => setPending(null)}
          onClose={() => setPending(null)}
        >
          <div className={`learn-tone--${selected.color}`}>
            <RewardIcon kind="key" />
            <p className="learn-eyebrow">ONE NEW DOOR</p>
            <h2 id="unlock-title">Unlock {selected.title}?</h2>
            <p>{selected.description}</p>
            <div className="learn-unlock-balance">
              <span>Available: {balance} ◇</span>
              <span>
                After unlocking: {Math.max(0, balance - selected.cost)} ◇
              </span>
            </div>
            <p>
              Your badges stay yours. This spends {selected.cost} diamonds once.
            </p>
            <button
              className="learn-button"
              disabled={balance < selected.cost}
              onClick={unlock}
            >
              Spend {selected.cost} diamonds & unlock ↗
            </button>
            <button
              className="learn-text-link"
              onClick={() => {
                modal.current?.close?.();
                setPending(null);
              }}
            >
              Keep saving
            </button>
            {message && <p role="alert">{message}</p>}
          </div>
        </dialog>
      )}
    </main>
  );
}
