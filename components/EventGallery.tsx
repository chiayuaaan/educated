"use client";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  eventCategories,
  historyEvents,
  type HistoryEvent,
} from "@/content/events";
import { WorldNav } from "./WorldNav";
import { BonusEventEntry } from "./UnlockEntries";
import { useEventNavigation } from "./EventNavigation";
export function EventGallery({ initialSlug }: { initialSlug?: string }) {
  const initial = Math.max(
    0,
    historyEvents.findIndex((e) => e.slug === initialSlug),
  );
  const [active, setActive] = useState(initial),
    [position, setPosition] = useState(initial),
    [dragging, setDragging] = useState(false);
  const target = useRef(initial),
    current = useRef(initial),
    raf = useRef(0),
    running = useRef(false),
    stage = useRef<HTMLDivElement>(null),
    gallery = useRef<HTMLElement>(null),
    menuOpen = useRef(false),
    reduced = useRef(false),
    drag = useRef<{ x: number; start: number; moved: boolean } | null>(null),
    suppress = useRef(false),
    wheelStart = useRef<number | null>(null),
    wheel = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navigate = useEventNavigation();
  const move = useCallback((value: number) => {
    if (menuOpen.current) return;
    target.current = Math.max(0, Math.min(historyEvents.length - 1, value));
    if (running.current) return;
    running.current = true;
    let last = 0;
    const tick = (time: number) => {
      if (menuOpen.current) {
        running.current = false;
        return;
      }
      const dt = Math.min(40, time - (last || time - 16));
      last = time;
      current.current = reduced.current
        ? target.current
        : current.current +
          (target.current - current.current) * (1 - Math.exp(-dt / 120));
      if (Math.abs(target.current - current.current) < 0.001) {
        current.current = target.current;
        running.current = false;
      }
      setPosition(current.current);
      setActive(Math.round(current.current));
      if (running.current) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, []);
  const onMenuOpenChange = useCallback(
    (open: boolean) => {
      if (menuOpen.current === open) return;
      menuOpen.current = open;
      if (open) {
        // Freeze existing motion as well as new wheel/drag/key input.
        cancelAnimationFrame(raf.current);
        running.current = false;
        if (wheel.current) clearTimeout(wheel.current);
        wheelStart.current = null;
        drag.current = null;
        setDragging(false);
      } else {
        move(Math.round(target.current));
      }
    },
    [move],
  );
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => (reduced.current = media.matches);
    update();
    media.addEventListener("change", update);
    return () => {
      media.removeEventListener("change", update);
      cancelAnimationFrame(raf.current);
      if (wheel.current) clearTimeout(wheel.current);
    };
  }, []);
  useLayoutEffect(() => {
    const el = gallery.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      // The modal is a DOM child of this gallery: leave its native scroll alone.
      if (e.ctrlKey || menuOpen.current) return;
      e.preventDefault();
      const d =
        (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) *
        (e.deltaMode === 1 ? 18 : 1);
      if (wheelStart.current === null)
        wheelStart.current = Math.round(target.current);
      move(target.current + Math.max(-0.35, Math.min(0.35, d * 0.004)));
      if (wheel.current) clearTimeout(wheel.current);
      wheel.current = setTimeout(() => {
        let destination = Math.round(target.current);
        const travelled = target.current - (wheelStart.current ?? 0);
        if (Math.abs(travelled) > 0.12 && destination === wheelStart.current)
          destination += Math.sign(travelled);
        wheelStart.current = null;
        move(destination);
      }, 150);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [move]);
  const selected = historyEvents[active];
  function enter(event: HistoryEvent, node: HTMLElement, index: number) {
    if (menuOpen.current) return;
    if (suppress.current) {
      suppress.current = false;
      return;
    }
    if (index !== active) {
      move(index);
      return;
    }
    navigate?.(event, node);
  }
  return (
    <main
      ref={gallery}
      className={`event-gallery ${dragging ? "is-dragging" : ""}`}
    >
      <WorldNav current="events" onMenuOpenChange={onMenuOpenChange} />
      <BonusEventEntry />
      <h1 className="sr-only">Events — step into a moment</h1>
      <div className="event-category-bar" aria-label="Event categories">
        <span>EXPLORE BY CHAPTER</span>
        {eventCategories.map((category, i) => (
          <button
            key={category}
            aria-pressed={selected.category === category}
            onClick={() => move(i)}
          >
            {category}
          </button>
        ))}
      </div>
      <section
        className="event-gallery-copy"
        aria-live="polite"
        key={selected.slug}
      >
        <span className="event-kicker">
          0{active + 1} / {selected.category}
        </span>
        <h2>
          {selected.title}
          <span className="event-gallery-subtitle">{selected.subtitle}</span>
        </h2>
        <dl>
          <div>
            <dt>WHEN</dt>
            <dd>{selected.date}</dd>
          </div>
          <div>
            <dt>WHERE</dt>
            <dd>{selected.place}</dd>
          </div>
        </dl>
        <p>{selected.intro}</p>
        <span className="event-gallery-hint">
          A place to enter. A person to ask.
          <br />
          Three details to discover.
        </span>
      </section>
      <section
        className="event-carousel"
        ref={stage}
        tabIndex={0}
        aria-label="Event carousel. Scroll, drag, or use left and right arrow keys."
        onKeyDown={(e) => {
          if (menuOpen.current) return;
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            move(
              Math.round(target.current) + (e.key === "ArrowRight" ? 1 : -1),
            );
          }
        }}
        onPointerDown={(e) => {
          if (e.button !== 0 || menuOpen.current) return;
          suppress.current = false;
          drag.current = { x: e.clientX, start: target.current, moved: false };
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const dx = e.clientX - drag.current.x;
          if (Math.abs(dx) > 5) {
            if (!drag.current.moved)
              e.currentTarget.setPointerCapture(e.pointerId);
            drag.current.moved = true;
            setDragging(true);
            move(
              drag.current.start -
                dx / (e.currentTarget.clientWidth < 700 ? 230 : 420),
            );
          }
        }}
        onPointerUp={() => {
          suppress.current = !!drag.current?.moved;
          drag.current = null;
          setDragging(false);
          move(Math.round(target.current));
        }}
        onPointerCancel={() => {
          drag.current = null;
          setDragging(false);
          move(Math.round(target.current));
        }}
      >
        {historyEvents.map((event, index) => {
          const distance = index - position,
            angle = distance * 48,
            radians = (angle * Math.PI) / 180;
          return (
            <article
              key={event.slug}
              aria-hidden={Math.abs(distance) > 1.65}
              className={`event-portal ${index === active ? "is-active" : ""}`}
              style={
                {
                  "--portal-x": `${(Math.sin(radians) * 490).toFixed(3)}px`,
                  "--portal-z": `${((Math.cos(radians) - 1) * 740).toFixed(3)}px`,
                  "--portal-angle": `${(-angle * 0.55).toFixed(3)}deg`,
                  zIndex: 10 - Math.round(Math.abs(distance) * 2),
                  opacity: Math.abs(distance) > 1.65 ? 0 : 1,
                } as React.CSSProperties
              }
            >
              <Link
                href={`/events/${event.slug}`}
                tabIndex={Math.abs(distance) > 1.65 ? -1 : 0}
                aria-label={`${index === active ? "Enter" : "Focus"} ${event.title} ${event.category}`}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  enter(
                    event,
                    e.currentTarget.querySelector(
                      ".event-portal__image",
                    ) as HTMLElement,
                    index,
                  );
                }}
              >
                <div className="event-portal__image">
                  <img
                    src={event.galleryImage}
                    alt={`Illustrated ${event.place} environment, ${event.date}`}
                    draggable={false}
                  />
                  <span className="event-portal__veil" />
                  <span className="event-portal__enter">
                    STEP INSIDE <i>↗</i>
                  </span>
                </div>
                <div className="event-portal__label">
                  <span>{event.year}</span>
                  <span>{event.category}</span>
                </div>
              </Link>
            </article>
          );
        })}
      </section>
      <footer className="event-gallery-footer">
        <span>
          EVENTS & PERIODS <i> / </i> HISTORY, FROM THE INSIDE
        </span>
        <div>
          <button
            onClick={() => move(active - 1)}
            disabled={active === 0}
            aria-label="Previous event"
          >
            ←
          </button>
          <span>
            0{active + 1} <i>/ 03</i>
          </span>
          <button
            onClick={() => move(active + 1)}
            disabled={active === 2}
            aria-label="Next event"
          >
            →
          </button>
        </div>
        <span>
          SCROLL OR DRAG TO WANDER <b>↔</b>
        </span>
      </footer>
    </main>
  );
}
