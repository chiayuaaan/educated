"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLearning } from "./LearningProvider";
import { badgeProgress, diamonds } from "@/lib/learning";
import { learningBadges } from "@/content/learning";
import { RewardIcon } from "./LearningArt";
type Area =
  | "intro"
  | "people"
  | "artwork"
  | "discover"
  | "events"
  | "personality"
  | "learn"
  | "collection"
  | "assistant"
  | "for-you"
  | "notes";
export function SiteMenu({
  onOpenChange,
}: {
  onOpenChange?: (open: boolean) => void;
} = {}) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    trigger = useRef<HTMLButtonElement>(null);
  const { state, ready } = useLearning();
  useEffect(() => {
    onOpenChange?.(open);
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.current?.showModal?.();
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open, onOpenChange]);
  function close() {
    dialog.current?.close?.();
    setOpen(false);
    trigger.current?.focus();
  }
  const badgeCount = learningBadges.filter((b) => {
    const p = badgeProgress(state, b.id);
    return p.current >= p.total;
  }).length;
  return (
    <>
      <button
        ref={trigger}
        className="site-menu-trigger"
        aria-label="Open navigation menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <span />
        <span />
        <span />
      </button>
      {open && (
        <dialog
          ref={dialog}
          className="site-menu"
          aria-label="Explore Educated"
          onCancel={() => setOpen(false)}
          onClose={() => setOpen(false)}
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div className="site-menu__sheet">
            <header>
              <Link href="/" className="world-nav__brand" onClick={close}>
                Educated<span>?</span>
              </Link>
              <button aria-label="Close navigation menu" onClick={close}>
                ×
              </button>
            </header>
            <p className="learn-eyebrow">FOLLOW YOUR CURIOSITY</p>
            <nav aria-label="All experiences">
              {[
                {
                  href: "/for-you",
                  title: "For you",
                  sub: "Discoveries shaped by your curiosity",
                  icon: "compass",
                },
                {
                  href: "/assistant",
                  title: "AI learning assistant",
                  sub: "Ask a question. Find your next discovery.",
                  icon: "spark",
                },
                {
                  href: "/people",
                  title: "People",
                  sub: "A meeting across time",
                  icon: "eye",
                },
                {
                  href: "/artwork",
                  title: "Artwork",
                  sub: "The original collection",
                  icon: "star",
                },
                {
                  href: "/events",
                  title: "Events",
                  sub: "Step into the story",
                  icon: "book",
                },
                {
                  href: "/discover",
                  title: "Time & place",
                  sub: "Explore the globe and timeline",
                  icon: "compass",
                },
                {
                  href: "/heritage",
                  title: "AR heritage explorer",
                  sub: "A museum object in your own space",
                  icon: "eye",
                },
                {
                  href: "/learn",
                  title: "Learning playground",
                  sub: "Quizzes, flashcards & diamonds",
                  icon: "cards",
                },
                {
                  href: "/collection",
                  title: "Your collection",
                  sub: "Badges & bonus discoveries",
                  icon: "key",
                },
                {
                  href: "/personality",
                  title: "Find your match",
                  sub: "A notable-person personality quiz",
                  icon: "spark",
                },
                {
                  href: "/people?group=1",
                  title: "Group discussion",
                  sub: "Bring 2–4 minds to the table",
                  icon: "eye",
                },
                {
                  href: "/field-notes",
                  title: "Field notes",
                  sub: "AI notes studio & your notebook",
                  icon: "book",
                },
              ].map((item, i) => (
                <Link href={item.href} onClick={close} key={item.href}>
                  <span className={`site-menu__icon tone-${i % 3}`}>
                    <RewardIcon kind={item.icon} />
                  </span>
                  <span>
                    <strong>{item.title}</strong>
                    <small>{item.sub}</small>
                  </span>
                  <span aria-hidden="true">↗</span>
                </Link>
              ))}
            </nav>
            <footer>
              <span>
                <RewardIcon />
                {ready ? diamonds(state) : "—"} diamonds
              </span>
              <span>
                {badgeCount}/{learningBadges.length} badges
              </span>
              <small>Saved on this device. No real-money value.</small>
            </footer>
          </div>
        </dialog>
      )}
    </>
  );
}
export function WorldNav({
  current = "intro",
  light = false,
  inline = false,
  onMenuOpenChange,
}: {
  current?: Area;
  light?: boolean;
  inline?: boolean;
  onMenuOpenChange?: (open: boolean) => void;
}) {
  return (
    <header
      className={`world-nav ${light ? "world-nav--light" : ""} ${inline ? "world-nav--inline" : ""}`}
    >
      <div className="world-nav__identity">
        <SiteMenu onOpenChange={onMenuOpenChange} />
        <Link className="world-nav__brand" href="/" aria-label="Educated home">
          Educated<span>?</span>
        </Link>
      </div>
      <nav className="world-nav__links" aria-label="Main learning areas">
        <Link
          href="/people"
          aria-current={current === "people" ? "page" : undefined}
        >
          People
        </Link>
        <Link
          href="/artwork"
          aria-current={current === "artwork" ? "page" : undefined}
        >
          Artwork
        </Link>
        <Link
          href="/events"
          aria-current={current === "events" ? "page" : undefined}
        >
          Events
        </Link>
        <Link
          className="world-nav__notes"
          href="/field-notes"
          aria-current={current === "notes" ? "page" : undefined}
        >
          Field notes ↗
        </Link>
      </nav>
    </header>
  );
}
