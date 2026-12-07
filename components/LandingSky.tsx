"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { HandwrittenTitle } from "./HandwrittenTitle";
import type { LandingInk } from "@/lib/landing-ink";
import "@/app/landing-sky.css";

const titles = [
  ["History,", "closer."],
  ["Follow your", "curiosity."],
  ["Your first", "steps."],
];
export const curiosityImages = [
  {
    image: "/landing/marie-curie.webp",
    title: "Marie Curie",
    credit: "Henri Manuel · c. 1920",
    href: "/people/marie-curie",
  },
  {
    image: "/artworks/the-great-wave.webp",
    title: "The Great Wave",
    credit: "Katsushika Hokusai",
    href: "/artwork/the-great-wave",
  },
  {
    image: "/history/apollo-11.webp",
    title: "Apollo 11",
    credit: "A new view of the world",
    href: "/events/apollo-11",
  },
  {
    image: "/landing/albert-einstein.webp",
    title: "Albert Einstein",
    credit: "Ferdinand Schmutzer · 1921",
    href: "/people",
  },
  {
    image: "/artworks/the-bedroom.webp",
    title: "The Bedroom",
    credit: "Vincent van Gogh",
    href: "/artwork/the-bedroom",
  },
  {
    image: "/history/first-flight.webp",
    title: "The first flight",
    credit: "An idea takes flight",
    href: "/discover",
  },
  {
    image: "/history/mandela.webp",
    title: "Nelson Mandela",
    credit: "A moment of change",
    href: "/people",
  },
  {
    image: "/artworks/little-dancer-cutout-v2.webp",
    title: "Little Dancer, Aged Fourteen",
    credit: "Edgar Degas",
    href: "/artwork/little-dancer",
  },
  {
    image: "/history/gutenberg-bible.webp",
    title: "The printing press",
    credit: "Ideas, shared further",
    href: "/events/gutenberg-workshop",
  },
];
const tutorial = [
  {
    name: "Choose",
    title: "Find a spark.",
    description:
      "Choose a person, a moment or a masterpiece. There’s no set route.",
    action: "Meet someone",
    href: "/people",
    image: "/landing/mandela-cutout.webp",
    caption: "Nelson Mandela",
    alt: "Nelson Mandela, isolated from the photograph’s background",
    cutout: true,
  },
  {
    name: "Ask",
    title: "Ask what comes to mind.",
    description:
      "Type or speak a question. Follow an answer somewhere unexpected.",
    action: "Try the learning assistant",
    href: "/assistant",
    image: "/landing/timeline.jpg",
    caption: "Follow a thread through time",
    alt: "The supplied timeline of historical objects and inventions",
  },
  {
    name: "Keep",
    title: "Keep a little of it.",
    description:
      "Turn a conversation into field notes. Come back for a short quiz when you’re ready.",
    action: "Open field notes",
    href: "/field-notes",
    image: "/landing/talking-people.jpg",
    caption: "A conversation worth keeping",
    alt: "Talking People, original painting",
  },
  {
    name: "Explore",
    image: "/landing/explore.jpg",
    caption: "Keep exploring",
    alt: "The supplied colourful drawing of three young explorers",
  },
];

function FormingArtwork({
  image,
  visible,
  settled,
  contained = false,
  alt,
}: {
  image: string;
  visible: boolean;
  settled: boolean;
  contained?: boolean;
  alt: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const controller = useRef<LandingInk | null>(null);
  const current = useRef({ settled });
  current.current = { settled };
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!visible || !canvas.current) return;
    let cancelled = false;
    let observer: ResizeObserver | undefined;
    let ink: LandingInk | undefined;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => ink?.setScene(0, !motion.matches);
    import("@/lib/landing-ink")
      .then(({ createLandingInk }) =>
        createLandingInk(canvas.current!, { image, contained }),
      )
      .then((result) => {
        if (cancelled) {
          result.dispose();
          return;
        }
        ink = result;
        controller.current = result;
        const resize = () => {
          if (!canvas.current) return;
          const rect = canvas.current.getBoundingClientRect();
          result.resize(rect.width, rect.height);
        };
        resize();
        observer = new ResizeObserver(resize);
        observer.observe(canvas.current!);
        result.setScene(0, false);
        // Formation starts after the automatic upward camera move has finished.
        result.setVisible(current.current.settled, !motion.matches);
        setReady(true);
        motion.addEventListener("change", sync);
      })
      .catch(() => {
        /* Retain the source image if canvas is unavailable. */
      });
    return () => {
      cancelled = true;
      observer?.disconnect();
      motion.removeEventListener("change", sync);
      ink?.dispose();
      controller.current = null;
      setReady(false);
    };
  }, [visible, image, contained]);
  useEffect(() => {
    if (settled)
      controller.current?.setVisible(
        true,
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      );
  }, [settled]);
  return (
    <div
      className="landing-forming-art"
      data-ready={ready}
      role="img"
      aria-label={alt}
    >
      <img src={image} alt="" />
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}

function CuriosityLoop({ active }: { active: boolean }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!active || paused || motion.matches) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % curiosityImages.length);
    }, 4300);
    return () => window.clearInterval(timer);
  }, [active, paused]);
  const selected = curiosityImages[index];
  return (
    <>
      <figure
        className="landing-sky__loop"
        aria-label="People, moments and masterpieces"
      >
        {curiosityImages.map((item, i) => (
          <img
            key={item.image}
            src={item.image}
            alt={i === index ? item.title : ""}
            aria-hidden={i !== index}
            data-current={i === index}
            decoding="async"
          />
        ))}
        <figcaption>
          <Link href={selected.href}>
            {selected.title}
            <span>{selected.credit}</span>
          </Link>
        </figcaption>
      </figure>
      <div className="landing-sky__loop-controls">
        <button aria-pressed={paused} onClick={() => setPaused(!paused)}>
          {paused ? "Play images" : "Pause images"}
        </button>
        <button
          aria-label="Next image"
          onClick={() => setIndex((i) => (i + 1) % curiosityImages.length)}
        >
          Next ↗
        </button>
      </div>
    </>
  );
}

export function LandingSky({
  chapter,
  active,
  settled = active,
  tutorialStep = 0,
  onBack,
}: {
  chapter: number;
  active: boolean;
  settled?: boolean;
  tutorialStep?: number;
  onBack(): void;
}) {
  const [step, setStep] = useState(tutorialStep);
  const wheel = useRef({ amount: 0, at: 0 });
  const touch = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    if (active && chapter === 2) setStep(tutorialStep);
  }, [active, chapter, tutorialStep]);
  const changeStep = (direction: number) =>
    setStep((s) => Math.min(3, Math.max(0, s + direction)));
  return (
    <section
      className={`landing-sky landing-sky--chapter-${chapter}`}
      aria-label="Discover Educated"
      data-settled={settled}
      onWheel={(event) => {
        if (chapter !== 2 || !settled) return;
        const now = performance.now();
        if (now - wheel.current.at < 650) return;
        wheel.current.amount += event.deltaY;
        if (Math.abs(wheel.current.amount) > 55) {
          changeStep(Math.sign(wheel.current.amount));
          wheel.current = { amount: 0, at: now };
        }
      }}
      onPointerDown={(event) => {
        touch.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerUp={(event) => {
        const start = touch.current;
        touch.current = null;
        if (
          !start ||
          chapter !== 2 ||
          !settled ||
          (event.target instanceof Element && event.target.closest("a,button"))
        )
          return;
        const dx = start.x - event.clientX,
          dy = start.y - event.clientY;
        if (Math.max(Math.abs(dx), Math.abs(dy)) > 45)
          changeStep(Math.sign(Math.abs(dx) > Math.abs(dy) ? dx : dy));
      }}
      onKeyDown={(event) => {
        if (
          event.target instanceof HTMLInputElement ||
          event.target instanceof HTMLTextAreaElement
        )
          return;
        if (event.key === "Escape") {
          event.preventDefault();
          onBack();
        }
        if (
          chapter === 2 &&
          settled &&
          ["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(
            event.key,
          )
        ) {
          event.preventDefault();
          changeStep(["ArrowRight", "ArrowDown"].includes(event.key) ? 1 : -1);
        }
      }}
    >
      <button
        className="landing-sky__back"
        onClick={onBack}
        disabled={!settled}
      >
        Back to the road
      </button>
      <div className="landing-sky__copy" key={`copy-${chapter}`}>
        <h2>
          <HandwrittenTitle lines={titles[chapter]} />
        </h2>
      </div>
      {chapter === 0 && (
        <figure className="landing-sky__art">
          <FormingArtwork
            image="/artworks/the-thinker-cutout-v2.webp"
            visible={active}
            settled={settled}
            alt="The Thinker by Auguste Rodin, forming from moving ASCII characters"
          />
          <figcaption className="landing-sky__credit">
            <Link href="/artwork/the-thinker">
              The Thinker<span>Auguste Rodin</span>
            </Link>
          </figcaption>
        </figure>
      )}
      {chapter === 1 && <CuriosityLoop active={active && settled} />}
      {chapter === 2 && (
        <div className="landing-memory" aria-label="Guidance images">
          {tutorial.map((item, i) => (
            <figure
              key={item.name}
              className={`landing-memory__card ${item.cutout ? "landing-memory__card--cutout" : ""}`}
              data-position={Math.max(-2, Math.min(2, i - step))}
              aria-hidden={i !== step}
            >
              <div className="landing-memory__visual">
                <img src={item.image} alt={i === step ? item.alt : ""} />
              </div>
              <figcaption>{item.caption}</figcaption>
            </figure>
          ))}
        </div>
      )}
      <div className="landing-sky__details" key={`details-${chapter}`}>
        {chapter === 0 && (
          <>
            <p>
              A conversation with the past.
              <br />A new way to see the present.
            </p>
            <p>
              Meet the minds, moments and masterpieces that still shape our
              world.
            </p>
            <button
              className="landing-sky__text-link"
              onClick={onBack}
              disabled={!settled}
            >
              Find your way in
            </button>
          </>
        )}
        {chapter === 1 && (
          <nav
            className="landing-sky__possibilities"
            aria-label="Ways to explore"
          >
            <Link href="/people">
              <span>People</span>
              <small>Ask a remarkable mind.</small>
            </Link>
            <Link href="/artwork">
              <span>Artwork</span>
              <small>Look beyond the frame.</small>
            </Link>
            <Link href="/events">
              <span>Events</span>
              <small>Step into another time.</small>
            </Link>
            <Link href="/learn" className="landing-sky__text-link">
              Make it stick with a short challenge
            </Link>
          </nav>
        )}
        {chapter === 2 && (
          <div className="landing-sky__tutorial">
            <div
              className="landing-sky__steps"
              role="group"
              aria-label="Tutorial steps"
            >
              {tutorial.map((item, i) => (
                <button
                  key={item.name}
                  aria-pressed={i === step}
                  onClick={() => setStep(i)}
                >
                  {i + 1}
                  <span>{item.name}</span>
                </button>
              ))}
            </div>
            {step < 3 ? (
              <div
                className="landing-sky__instruction"
                key={step}
                aria-live="polite"
              >
                <h3>{tutorial[step].title}</h3>
                <p>{tutorial[step].description}</p>
                <Link
                  className="landing-sky__text-link"
                  href={tutorial[step].href!}
                >
                  {tutorial[step].action}
                </Link>
              </div>
            ) : (
              <nav className="landing-sky__start" aria-label="Start exploring">
                <Link href="/people">Explore people</Link>
                <Link href="/artwork">Artwork</Link>
                <Link href="/events">Events</Link>
              </nav>
            )}
          </div>
        )}
      </div>
      {chapter === 2 && (
        <div
          className="landing-memory__controls"
          aria-label="Guidance navigation"
        >
          <button
            aria-label="Previous guidance step"
            disabled={step === 0}
            onClick={() => changeStep(-1)}
          >
            ←
          </button>
          <span>{String(step + 1).padStart(2, "0")} / 04</span>
          <button
            aria-label="Next guidance step"
            disabled={step === 3}
            onClick={() => changeStep(1)}
          >
            →
          </button>
        </div>
      )}
    </section>
  );
}
