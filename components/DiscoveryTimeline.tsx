"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { kindColors, type MomentKind } from "@/content/discovery";
import {
  discoveryQuery,
  filterMoments,
  momentHref,
  selectedPlace,
  type DiscoverySelection,
} from "@/lib/discovery";
import { WorldNav } from "./WorldNav";

export function DiscoveryTimeline({
  selection,
}: {
  selection: DiscoverySelection;
}) {
  const [kind, setKind] = useState<MomentKind | undefined>();
  const [expanded, setExpanded] = useState<string | null>(null);
  const moments = useMemo(
    () => filterMoments(selection, kind),
    [selection, kind],
  );
  const all = filterMoments(selection);
  const [active, setActive] = useState(all[0]?.slug ?? "");
  const [view, setView] = useState<"journey" | "index">("journey");
  const list = useRef<HTMLDivElement>(null);
  const query = discoveryQuery(selection);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) setActive(entry.target.id);
      },
      { rootMargin: "-15% 0px -55% 0px", threshold: 0 },
    );
    list.current
      ?.querySelectorAll("[data-timeline-entry]")
      .forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [kind, view]);
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (all.some((moment) => moment.slug === id)) {
      setExpanded(id);
      document.getElementById(id)?.scrollIntoView({ block: "center" });
    }
    // Only a new selection restores its deep-linked entry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  return (
    <main className="atlas-results">
      <WorldNav current="discover" />
      <header className="atlas-results__heading">
        <Link className="atlas-back" href={`/discover?${query}`}>
          ← Refine your journey
        </Link>
        <p className="atlas-eyebrow">
          {selectedPlace(selection)} · {selection.start || "1"}—{selection.end}{" "}
          CE
        </p>
        <h1>
          Your journey, <em>through time.</em>
        </h1>
        <div className="atlas-results__subtitle">
          <p>
            {all.length
              ? `${kind ? `${moments.length} of ` : ""}${all.length} ${all.length === 1 ? "moment. Take your time with it." : "moments. Follow the years between them."}`
              : "This part of the collection is still growing."}
          </p>
          <span>YOUR JOURNEY / 01</span>
        </div>
      </header>
      <div className="atlas-results__toolbar">
        <div
          className="atlas-type-filters"
          aria-label="Filter timeline by topic"
        >
          {(
            [undefined, "Event", "Invention", "Person", "Artwork"] as const
          ).map((value) => (
            <button
              key={value ?? "all"}
              aria-pressed={kind === value}
              onClick={() => setKind(value)}
            >
              {value
                ? value === "Person"
                  ? "People"
                  : `${value}s`
                : "Everything"}
              <small>{filterMoments(selection, value).length}</small>
            </button>
          ))}
        </div>
        <div className="atlas-view-switch" aria-label="Timeline presentation">
          <button
            aria-pressed={view === "journey"}
            onClick={() => setView("journey")}
          >
            Journey
          </button>
          <button
            aria-pressed={view === "index"}
            onClick={() => setView("index")}
          >
            Index
          </button>
        </div>
      </div>
      {moments.length ? (
        <div
          className={`atlas-timeline-layout ${view === "index" ? "is-index" : ""}`}
        >
          <nav className="atlas-year-index" aria-label="Jump to a moment">
            <span className="atlas-eyebrow">FOLLOW THE YEARS</span>
            {moments.map((moment) => (
              <a
                key={moment.slug}
                href={`#${moment.slug}`}
                aria-current={active === moment.slug ? "location" : undefined}
                onClick={() => {
                  setActive(moment.slug);
                  if (!moment.href) setExpanded(moment.slug);
                }}
              >
                <span>{moment.year}</span>
                <i style={{ background: kindColors[moment.kind] }} />
                <small>{moment.title}</small>
              </a>
            ))}
            <Link
              href={`/discover?${query}`}
              className="atlas-year-index__edit"
            >
              Change time or place ↗
            </Link>
          </nav>
          <div className="atlas-timeline" ref={list}>
            {moments.map((moment, index) => (
              <article
                key={moment.slug}
                id={moment.slug}
                data-timeline-entry
                className="atlas-timeline-entry"
                style={
                  {
                    "--moment-color": kindColors[moment.kind],
                  } as React.CSSProperties
                }
              >
                <div className="atlas-timeline-entry__year">
                  <span>{moment.year}</span>
                  <i />
                </div>
                <div className="atlas-timeline-entry__body">
                  <div className="atlas-timeline-entry__text">
                    <p className="atlas-eyebrow">
                      <i />
                      {moment.kind}{" "}
                      <span>/{String(index + 1).padStart(2, "0")}</span>
                    </p>
                    <h2>{moment.title}</h2>
                    <p className="atlas-timeline-entry__place">
                      {moment.place} · {moment.date}
                    </p>
                    <p className="atlas-timeline-entry__summary">
                      {moment.summary}
                    </p>
                    {moment.href ? (
                      <Link
                        className="atlas-text-link"
                        href={momentHref(moment.slug, selection)}
                      >
                        {moment.fullStory
                          ? "Step into this story"
                          : moment.kind === "Artwork"
                            ? "Enter the artwork room"
                            : moment.href.startsWith("/events/")
                              ? "Step inside this scene"
                              : moment.href === "/people/isaac-newton"
                                ? "Meet Isaac Newton"
                                : "Meet Marie Curie"}
                        <span>↗</span>
                      </Link>
                    ) : (
                      <button
                        className="atlas-text-link"
                        aria-expanded={expanded === moment.slug}
                        onClick={() =>
                          setExpanded((current) =>
                            current === moment.slug ? null : moment.slug,
                          )
                        }
                      >
                        {expanded === moment.slug
                          ? "Close this moment"
                          : "Look a little closer"}
                        <span>{expanded === moment.slug ? "−" : "+"}</span>
                      </button>
                    )}
                  </div>
                  <div
                    className={`atlas-timeline-entry__image ${moment.kind === "Artwork" ? "is-artwork" : ""}`}
                  >
                    <Image
                      src={moment.image}
                      alt={moment.alt}
                      fill
                      sizes="(max-width: 700px) 80vw, 28vw"
                    />
                    <span>
                      {moment.fullStory
                        ? "INTERACTIVE STORY"
                        : moment.href
                          ? "CONNECTED ROOM"
                          : "A MOMENT IN THE COLLECTION"}
                    </span>
                  </div>
                  {expanded === moment.slug && !moment.href && (
                    <div className="atlas-timeline-entry__expanded">
                      <p>{moment.detail}</p>
                      <a
                        href={moment.source.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {moment.source.name} ↗
                      </a>
                      <small>{moment.imageCredit}</small>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : (
        <section className="atlas-empty">
          <span aria-hidden="true">◎</span>
          <h2>
            {all.length
              ? "A different thread to follow."
              : "Room for more discoveries."}
          </h2>
          <p>
            {all.length
              ? "There are no moments in this topic for your selection. Try Everything to see the rest of your journey."
              : "No moments are in this place and period yet. Widen your years, return to Worldwide, or explore one of the two complete stories."}
          </p>
          <div>
            {all.length ? (
              <button onClick={() => setKind(undefined)}>
                Show everything ↗
              </button>
            ) : (
              <>
                <Link href="/discover/results?start=1400&end=2000">
                  Explore worldwide ↗
                </Link>
                <Link href={`/discover?${query}`}>Adjust my selection</Link>
              </>
            )}
          </div>
        </section>
      )}
      <footer className="atlas-journey-end">
        <span className="atlas-eyebrow">
          THERE IS ALWAYS ANOTHER CONNECTION
        </span>
        <h2>Where to next?</h2>
        <Link href={`/discover?${query}`}>
          Turn the world again <span>↗</span>
        </Link>
      </footer>
    </main>
  );
}
