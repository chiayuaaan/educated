"use client";

import Link from "next/link";
import { useRef, useState, type CSSProperties } from "react";
import { artworks, type Artwork } from "@/content/artworks";
import { ArtworkVisual } from "./ArtworkVisual";
import { ArtworkConversation } from "./ArtworkConversation";
import { ArtworkRouteLink } from "./ArtworkNavigation";
import { TopicActivity } from "./RewardGate";
import { WorldNav } from "./WorldNav";
import { useLearning } from "./LearningProvider";
import { rewardUnlocked } from "@/lib/learning";
import { rewardForHref } from "@/content/learning";

export function ArtworkDetail({ work }: { work: Artwork }) {
  const { state } = useLearning();
  const available = artworks.filter((a) => {
    const r = rewardForHref(`/artwork/${a.slug}`);
    return !r || rewardUnlocked(state, r.id);
  });
  const [note, setNote] = useState<"story" | "looking">("story");
  const [zoomLevel, setZoomLevel] = useState(100);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const zoom = useRef<HTMLDialogElement>(null);
  const panStart = useRef<{
    x: number;
    y: number;
    startX: number;
    startY: number;
  } | null>(null);
  const index = Math.max(
    0,
    available.findIndex((item) => item.slug === work.slug),
  );
  const next = available[(index + 1) % available.length];
  const previous = available[(index - 1 + available.length) % available.length];
  function inspect() {
    setZoomLevel(100);
    setPan({ x: 0, y: 0 });
    zoom.current?.showModal();
  }

  return (
    <main className="art-detail">
      <WorldNav inline current="artwork" />
      <div className="art-detail__nav art-detail__context">
        <ArtworkRouteLink
          href={`/artwork?work=${work.slug}`}
          work={work}
          className="art-detail__back"
        >
          <span>←</span> Collection
        </ArtworkRouteLink>
        <span>LOOK. QUESTION. DISCOVER.</span>
        <span className="art-detail__number">
          {String(index + 1).padStart(2, "0")} <i>/</i>{" "}
          {String(available.length).padStart(2, "0")}
        </span>
      </div>
      <div className="art-detail__layout" key={work.slug}>
        <aside className="art-notes" aria-label="About this artwork">
          <span className="art-notes__eyebrow">
            {work.kind} / {work.period}
          </span>
          <h1>{work.title}</h1>
          <p className="art-notes__artist">{work.artist}</p>
          <dl className="art-notes__facts">
            <div>
              <dt>Made</dt>
              <dd>{work.date}</dd>
            </div>
            <div>
              <dt>Medium</dt>
              <dd>{work.medium}</dd>
            </div>
          </dl>
          <div className="art-notes__switch" aria-label="Artwork notes">
            <button
              type="button"
              aria-pressed={note === "story"}
              onClick={() => setNote("story")}
            >
              Context
            </button>
            <button
              type="button"
              aria-pressed={note === "looking"}
              onClick={() => setNote("looking")}
            >
              Look for this
            </button>
          </div>
          <p className="art-notes__body" key={note}>
            {note === "story" ? work.story : work.looking}
          </p>
          <a
            className="art-notes__source"
            href={work.source}
            target="_blank"
            rel="noreferrer"
          >
            Museum record <span>↗</span>
          </a>
          {(work.slug === "the-great-wave" ||
            work.slug === "wheat-field-with-cypresses") && (
            <TopicActivity
              topicId={work.slug === "the-great-wave" ? "wave" : "cypresses"}
            />
          )}
        </aside>
        <section className="art-object" aria-label={work.title}>
          <div className="art-object__topline">
            <span>THE ORIGINAL</span>
            <button
              type="button"
              onClick={inspect}
              aria-label={`Enlarge ${work.title}`}
            >
              Inspect <span>⤢</span>
            </button>
          </div>
          <button
            className="art-object__canvas"
            type="button"
            onClick={inspect}
            aria-label={`View ${work.title} enlarged`}
          >
            <ArtworkVisual work={work} priority />
          </button>
          <div className="art-object__toolbar">
            <ArtworkRouteLink
              href={`/artwork/${previous.slug}`}
              work={previous}
              label={`Previous artwork: ${previous.title}`}
            >
              <span>←</span>
            </ArtworkRouteLink>
            <button
              type="button"
              className="art-object__ask"
              onClick={() => {
                document
                  .getElementById("artwork-conversation")
                  ?.scrollIntoView({
                    block: "start",
                    behavior: window.matchMedia(
                      "(prefers-reduced-motion: reduce)",
                    ).matches
                      ? "auto"
                      : "smooth",
                  });
                if (window.matchMedia("(min-width: 701px)").matches)
                  document
                    .getElementById("artwork-question")
                    ?.focus({ preventScroll: true });
              }}
            >
              Ask the guide <span>↘</span>
            </button>
            <ArtworkRouteLink
              href={`/artwork/${next.slug}`}
              work={next}
              label={`Next artwork: ${next.title}`}
            >
              <span>→</span>
            </ArtworkRouteLink>
          </div>
          <p className="art-object__credit">
            {work.credit}
            <span>
              {work.presentation.image !== work.image
                ? "Background removed for display"
                : "Original composition · unaltered"}
            </span>
          </p>
        </section>
        <ArtworkConversation key={work.slug} work={work} />
      </div>
      <dialog
        ref={zoom}
        className={`art-inspector ${zoomLevel > 100 ? "is-zoomed" : ""}`}
        aria-label={`Inspect ${work.title}`}
        onClose={() => (panStart.current = null)}
      >
        <header>
          <div>
            <span>LOOK CLOSER</span>
            <h2>{work.title}</h2>
          </div>
          <button
            type="button"
            aria-label="Close enlarged artwork"
            onClick={() => zoom.current?.close()}
          >
            Close <span>×</span>
          </button>
        </header>
        <div
          className="art-inspector__viewport"
          onDoubleClick={() => {
            setZoomLevel(zoomLevel === 100 ? 180 : 100);
            setPan({ x: 0, y: 0 });
          }}
          onPointerDown={(event) => {
            if (zoomLevel <= 100) return;
            panStart.current = {
              x: event.clientX,
              y: event.clientY,
              startX: pan.x,
              startY: pan.y,
            };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (!panStart.current) return;
            setPan({
              x: panStart.current.startX + event.clientX - panStart.current.x,
              y: panStart.current.startY + event.clientY - panStart.current.y,
            });
          }}
          onPointerUp={() => (panStart.current = null)}
          onPointerCancel={() => (panStart.current = null)}
        >
          <div
            className="art-inspector__work"
            style={
              {
                "--zoom": zoomLevel / 100,
                "--pan-x": `${pan.x}px`,
                "--pan-y": `${pan.y}px`,
              } as CSSProperties
            }
          >
            <ArtworkVisual work={work} priority />
          </div>
        </div>
        <footer>
          <span>
            {zoomLevel > 100
              ? "Drag to explore the detail"
              : "Double-click the artwork to zoom"}
          </span>
          <div>
            <button
              type="button"
              aria-label="Zoom out"
              disabled={zoomLevel <= 100}
              onClick={() => {
                setZoomLevel(Math.max(100, zoomLevel - 25));
                setPan({ x: 0, y: 0 });
              }}
            >
              −
            </button>
            <output aria-label="Zoom level">{zoomLevel}%</output>
            <button
              type="button"
              aria-label="Zoom in"
              disabled={zoomLevel >= 250}
              onClick={() => setZoomLevel(Math.min(250, zoomLevel + 25))}
            >
              +
            </button>
            <button
              type="button"
              className="art-inspector__reset"
              onClick={() => {
                setZoomLevel(100);
                setPan({ x: 0, y: 0 });
              }}
            >
              Reset
            </button>
          </div>
        </footer>
      </dialog>
    </main>
  );
}
