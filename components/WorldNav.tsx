"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLearning } from "./LearningProvider";
import { badgeProgress, diamonds } from "@/lib/learning";
import { learningBadges } from "@/content/learning";
import { RewardIcon } from "./LearningArt";
import { BrandLogo } from "./BrandLogo";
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
  | "roleplay"
  | "notes";

const menuGroups = [
  {
    title: "Explore",
    items: [
      { href: "/people", title: "People", area: "people" },
      { href: "/artwork", title: "Artwork", area: "artwork" },
      { href: "/events", title: "Events", area: "events" },
      { href: "/discover", title: "Time & place", area: "discover" },
      { href: "/heritage", title: "AR heritage explorer", area: "heritage" },
      { href: "/roleplay", title: "Historical role-play", area: "roleplay" },
    ],
  },
  {
    title: "Learn & discuss",
    items: [
      { href: "/assistant", title: "AI learning assistant", area: "assistant" },
      {
        href: "/people?group=1",
        title: "Group discussion",
        area: "discussion",
      },
      { href: "/learn", title: "Learning playground", area: "learn" },
      { href: "/personality", title: "Find your match", area: "personality" },
    ],
  },
  {
    title: "Your space",
    items: [
      { href: "/for-you", title: "For you", area: "for-you" },
      { href: "/field-notes", title: "Field notes", area: "notes" },
      { href: "/collection", title: "Your collection", area: "collection" },
    ],
  },
] as const;

export function SiteMenu({
  onOpenChange,
  current = "intro",
}: {
  onOpenChange?: (open: boolean) => void;
  current?: Area;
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
              <Link
                href="/"
                className="world-nav__brand"
                aria-label="Educated home"
                onClick={close}
              >
                <BrandLogo />
              </Link>
              <button aria-label="Close navigation menu" onClick={close}>
                ×
              </button>
            </header>
            <nav aria-label="All experiences">
              {menuGroups.map((group, index) => (
                <section
                  className="site-menu__group"
                  aria-labelledby={`menu-group-${index}`}
                  key={group.title}
                >
                  <h2 id={`menu-group-${index}`}>{group.title}</h2>
                  <ul>
                    {group.items.map((item) => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={close}
                          aria-current={
                            current === item.area ? "page" : undefined
                          }
                        >
                          {item.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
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
        <SiteMenu current={current} onOpenChange={onMenuOpenChange} />
        <Link className="world-nav__brand" href="/" aria-label="Educated home">
          <BrandLogo light={light} />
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
