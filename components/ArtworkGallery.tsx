"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { artworks } from "@/content/artworks";
import {
  artworkCylinderPose,
  artworkDistance,
  artworkSideScale,
  nearestArtworkPosition,
  wrapArtworkIndex,
} from "@/lib/artwork-carousel";
import { ArtworkVisual } from "./ArtworkVisual";
import { ArtworkRouteLink, useArtworkNavigation } from "./ArtworkNavigation";
import { WorldNav } from "./WorldNav";
import Link from "next/link";
import { useLearning } from "./LearningProvider";
import { rewardUnlocked } from "@/lib/learning";
import { rewardForHref } from "@/content/learning";
import { RewardIcon } from "./LearningArt";

type Filter = "All works" | "Paintings" | "Sculptures" | "Prints";
const filters: Filter[] = ["All works", "Paintings", "Sculptures", "Prints"];
const kinds = {
  Paintings: "Painting",
  Sculptures: "Sculpture",
  Prints: "Print",
};

export function ArtworkGallery({ initialSlug }: { initialSlug?: string }) {
  const { state } = useLearning();
  const [filter, setFilter] = useState<Filter>("All works");
  const works = useMemo(
    () =>
      artworks.filter(
        (work) =>
          (filter === "All works" || work.kind === kinds[filter]) &&
          (!rewardForHref(`/artwork/${work.slug}`) ||
            rewardUnlocked(state, rewardForHref(`/artwork/${work.slug}`)!.id)),
      ),
    [filter, state.purchases],
  );
  const initial = Math.max(
    0,
    works.findIndex((work) => work.slug === initialSlug),
  );
  const [active, setActive] = useState(initial);
  const [hovered, setHovered] = useState<number | null>(null);
  const [moving, setMoving] = useState(false);
  const [dragging, setDragging] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLElement | null)[]>([]);
  const progress = useRef(initial);
  const target = useRef(initial);
  const activeRef = useRef(initial);
  const drag = useRef<{
    x: number;
    start: number;
    moved: boolean;
    pointer: number;
  } | null>(null);
  const suppressClick = useRef(false);
  const reducedMotion = useRef(false);
  const wake = useRef<() => void>(() => {});
  const router = useRouter();
  const navigation = useArtworkNavigation();

  function moveTo(position: number) {
    target.current =
      works.length < 4
        ? Math.max(0, Math.min(works.length - 1, position))
        : position;
    wake.current();
  }
  function focusWork(index: number) {
    moveTo(nearestArtworkPosition(index, target.current, works.length));
  }

  useLayoutEffect(() => {
    const node = stage.current;
    if (!node) return;
    progress.current = initial;
    target.current = initial;
    activeRef.current = initial;
    setActive(initial);
    setHovered(null);
    setMoving(false);
    let width = node.clientWidth;
    let frame = 0;
    let running = false;
    let lastTime = 0;
    let settle: ReturnType<typeof setTimeout> | undefined;
    let wheelStart: number | null = null;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotion.current = media.matches;
    const onMotion = () => {
      reducedMotion.current = media.matches;
    };
    media.addEventListener("change", onMotion);

    function paint() {
      cards.current.forEach((card, index) => {
        if (!card || index >= works.length) return;
        const distance = artworkDistance(index, progress.current, works.length);
        const pose = artworkCylinderPose(distance, width, works.length);
        const scale = artworkSideScale(distance);
        card.style.transform = `translate(-50%, -50%) translate3d(${pose.x}px, ${pose.y}px, ${pose.z}px) rotateY(${pose.rotation}deg) scale(${scale})`;
        card.style.opacity = String(pose.opacity);
        card.style.pointerEvents = pose.opacity > 0.2 ? "auto" : "none";
        card.setAttribute("aria-hidden", String(pose.opacity <= 0.05));
        const link = card.querySelector("a");
        if (link) link.tabIndex = pose.opacity > 0.2 ? 0 : -1;
      });
      const index = wrapArtworkIndex(
        Math.round(progress.current),
        works.length,
      );
      if (index !== activeRef.current) {
        activeRef.current = index;
        setActive(index);
      }
    }
    function tick(now: number) {
      const elapsed = Math.min(40, now - (lastTime || now - 16));
      lastTime = now;
      const difference = target.current - progress.current;
      progress.current = reducedMotion.current
        ? target.current
        : progress.current + difference * (1 - Math.exp(-elapsed / 105));
      if (Math.abs(difference) < 0.001 && !drag.current) {
        progress.current = target.current;
        paint();
        running = false;
        setMoving(false);
        return;
      }
      paint();
      frame = requestAnimationFrame(tick);
    }
    wake.current = () => {
      if (running) return;
      running = true;
      lastTime = 0;
      setMoving(true);
      frame = requestAnimationFrame(tick);
    };
    paint();
    const observer = new ResizeObserver(() => {
      width = node.clientWidth;
      paint();
    });
    observer.observe(node);
    function onWheel(event: WheelEvent) {
      if (event.ctrlKey || works.length < 2) return;
      event.preventDefault();
      const raw =
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : event.deltaY;
      const delta =
        raw * (event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? 500 : 1);
      if (wheelStart === null) wheelStart = Math.round(target.current);
      moveTo(target.current + Math.max(-0.55, Math.min(0.55, delta * 0.004)));
      clearTimeout(settle);
      settle = setTimeout(() => {
        let destination = Math.round(target.current);
        const travelled = target.current - (wheelStart ?? 0);
        if (Math.abs(travelled) > 0.12 && destination === wheelStart)
          destination += Math.sign(travelled);
        wheelStart = null;
        moveTo(destination);
      }, 130);
    }
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(settle);
      observer.disconnect();
      media.removeEventListener("change", onMotion);
      node.removeEventListener("wheel", onWheel);
      wake.current = () => {};
    };
  }, [works, initialSlug, initial]);

  const safeActive = Math.min(active, works.length - 1);
  const selected = works[Math.min(hovered ?? safeActive, works.length - 1)];
  useEffect(() => {
    router.prefetch(`/artwork/${works[safeActive].slug}`);
  }, [router, works, safeActive]);

  return (
    <main
      className={`art-carousel ${moving ? "is-moving" : ""} ${dragging ? "is-dragging" : ""}`}
    >
      <WorldNav current="artwork" />
      <Link
        className="learn-bonus-entry"
        href={
          rewardUnlocked(state, "cypresses-painting")
            ? "/artwork/wheat-field-with-cypresses"
            : "/collection?focus=cypresses-painting"
        }
      >
        <RewardIcon kind="key" />
        {rewardUnlocked(state, "cypresses-painting")
          ? "Your bonus Van Gogh is in the gallery"
          : "A bonus Van Gogh awaits · Collection ↗"}
      </Link>
      <h1 className="sr-only">The artwork collection</h1>
      <div className="art-carousel__filters" aria-label="Filter artworks">
        {filters.map((value) => (
          <button
            type="button"
            key={value}
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
          >
            {value}
          </button>
        ))}
      </div>
      <section
        className="art-caption"
        aria-label="Selected artwork"
        key={selected.slug}
      >
        <div className="art-caption__clip">
          <h2>{selected.title}</h2>
        </div>
        <dl>
          <div>
            <dt>Artist</dt>
            <dd>{selected.artist}</dd>
          </div>
          <div>
            <dt>Date</dt>
            <dd>{selected.date}</dd>
          </div>
          <div>
            <dt>Medium</dt>
            <dd>{selected.medium}</dd>
          </div>
        </dl>
        <div className="art-caption__clip">
          <p>{selected.summary}</p>
        </div>
      </section>
      <div
        ref={stage}
        className="art-carousel__stage"
        role="region"
        aria-label="Cylindrical artwork carousel. Scroll, drag, or use arrow keys to turn the collection."
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault();
            moveTo(
              Math.round(target.current) +
                (event.key === "ArrowRight" ? 1 : -1),
            );
          }
          if (event.key === "Home" || event.key === "End") {
            event.preventDefault();
            moveTo(event.key === "Home" ? 0 : works.length - 1);
          }
        }}
        onPointerDown={(event) => {
          if (event.button !== 0 || navigation?.busy) return;
          drag.current = {
            x: event.clientX,
            start: target.current,
            moved: false,
            pointer: event.pointerId,
          };
          suppressClick.current = false;
        }}
        onPointerMove={(event) => {
          const gesture = drag.current;
          if (!gesture || event.pointerId !== gesture.pointer) return;
          const dx = event.clientX - gesture.x;
          if (Math.abs(dx) > 7 && !gesture.moved) {
            gesture.moved = true;
            setDragging(true);
            event.currentTarget.setPointerCapture(event.pointerId);
          }
          if (gesture.moved)
            moveTo(
              gesture.start -
                dx / (event.currentTarget.clientWidth < 700 ? 205 : 340),
            );
        }}
        onPointerUp={(event) => {
          const gesture = drag.current;
          if (!gesture) return;
          drag.current = null;
          setDragging(false);
          suppressClick.current = gesture.moved;
          if (gesture.moved) {
            moveTo(Math.round(target.current));
            setHovered(null);
          }
          if (event.currentTarget.hasPointerCapture(event.pointerId))
            event.currentTarget.releasePointerCapture(event.pointerId);
        }}
        onPointerCancel={() => {
          drag.current = null;
          setDragging(false);
          moveTo(Math.round(target.current));
        }}
        onDragStart={(event) => event.preventDefault()}
      >
        <div className="art-carousel__ground" aria-hidden="true" />
        {works.map((work, index) => (
          <article
            ref={(node) => {
              cards.current[index] = node;
            }}
            key={work.slug}
            className={`art-orbit ${index === safeActive ? "is-current" : ""}`}
            onMouseEnter={() => {
              if (!drag.current) setHovered(index);
            }}
            onMouseLeave={() => setHovered(null)}
          >
            <ArtworkRouteLink
              href={`/artwork/${work.slug}`}
              work={work}
              className="art-orbit__link"
              label={`${index === safeActive ? "Explore" : "Centre"} ${work.title} by ${work.artist}`}
              onClick={(event) => {
                if (
                  event.metaKey ||
                  event.ctrlKey ||
                  event.shiftKey ||
                  event.altKey
                )
                  return;
                if (suppressClick.current) {
                  event.preventDefault();
                  suppressClick.current = false;
                  return;
                }
                if (
                  Math.abs(
                    artworkDistance(index, progress.current, works.length),
                  ) > 0.15
                ) {
                  event.preventDefault();
                  focusWork(index);
                }
              }}
            >
              <div className="art-orbit__visual">
                <ArtworkVisual work={work} priority={index < 3} />
              </div>
              <span className="art-orbit__open">
                Step closer <span>↗</span>
              </span>
            </ArtworkRouteLink>
          </article>
        ))}
      </div>
      <footer className="art-carousel__footer">
        <span className="art-carousel__instruction">
          Drag to turn <span>↔</span> Scroll to wander
        </span>
        <nav aria-label="Browse collection">
          <button
            type="button"
            aria-label="Previous artwork"
            disabled={
              works.length < 2 || (works.length < 4 && safeActive === 0)
            }
            onClick={() => moveTo(Math.round(target.current) - 1)}
          >
            ←
          </button>
          <span>
            {String(safeActive + 1).padStart(2, "0")}
            <i>/</i>
            {String(works.length).padStart(2, "0")}
          </span>
          <button
            type="button"
            aria-label="Next artwork"
            disabled={
              works.length < 2 ||
              (works.length < 4 && safeActive === works.length - 1)
            }
            onClick={() => moveTo(Math.round(target.current) + 1)}
          >
            →
          </button>
        </nav>
        <div className="art-carousel__dots" aria-label="Choose an artwork">
          {works.map((work, index) => (
            <button
              key={work.slug}
              type="button"
              aria-label={`Show ${work.title}`}
              aria-pressed={index === safeActive}
              onClick={() => focusWork(index)}
            />
          ))}
        </div>
      </footer>
      <p className="sr-only" aria-live="polite">
        {works[safeActive].title}, {works[safeActive].artist}.{" "}
        {works[safeActive].summary}
      </p>
    </main>
  );
}
