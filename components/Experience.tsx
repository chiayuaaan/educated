"use client";

import Image from "next/image";
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { WorldNav } from "./WorldNav";
import { LandingSky } from "./LandingSky";
import {
  landingJourney,
  landingAutoEntry,
  landingOpeningTrack,
  SKY_CAMERA_SECONDS,
  landingCloseTrack,
  SKY_TOTAL_SCREENS,
} from "@/lib/landing-journey";
import { roadFrame, type RoadViewport } from "@/lib/road-walk";
import { landingRoadFrame } from "@/lib/landing-camera";

const moments = [
  {
    id: "newton",
    src: "/illustrations/newton-flat-v2.png",
    alt: "Isaac Newton beneath an apple tree as an apple falls",
    className: "intro-moment--newton",
  },
  {
    id: "curie",
    src: "/illustrations/curie-flat-v2.png",
    alt: "Marie Curie examining luminous polonium and radium samples in her laboratory",
    className: "intro-moment--curie",
  },
  {
    id: "moon",
    src: "/illustrations/moon-flat-v2.png",
    alt: "An Apollo astronaut standing beside the United States flag on the Moon",
    className: "intro-moment--moon",
  },
  {
    id: "iwo",
    src: "/illustrations/iwo-flat-v2.png",
    alt: "Six servicemen raising the United States flag on Iwo Jima",
    className: "intro-moment--iwo",
  },
];

export function Experience() {
  const rootRef = useRef<HTMLElement>(null);
  const journeyRef = useRef<HTMLElement>(null);
  const skipRef = useRef<(() => void) | null>(null);
  const seekRef = useRef<((chapter: number, instant?: boolean) => void) | null>(
    null,
  );
  const backRef = useRef<(() => void) | null>(null);
  const enterRef = useRef<(() => void) | null>(null);
  const [sky, setSky] = useState({
    active: false,
    chapter: 0,
    settled: false,
  });
  const fadeId = `road-distance-${useId().replace(/:/g, "")}`;
  const initial = roadFrame(0, { width: 1280, height: 720 });

  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const root = rootRef.current,
      journey = journeyRef.current;
    if (!root || !journey) return;
    const stage = root.querySelector<HTMLElement>(".intro-stage")!;
    const ground = root.querySelector<HTMLElement>(".intro-ground")!;
    const skyPanel = root.querySelector<HTMLElement>(".intro-sky")!;
    const invite = root.querySelector<HTMLButtonElement>(".intro-look-invite")!;
    const copy = root.querySelector<HTMLElement>(".intro-copy")!;
    const progress = root.querySelector<HTMLElement>(".intro-progress span")!;
    const svg = root.querySelector<SVGSVGElement>(".intro-road-lines")!;
    const surface = svg.querySelector<SVGPathElement>(
      ".intro-road-lines__surface",
    )!;
    const edge = svg.querySelector<SVGPathElement>(".intro-road-lines__edge")!;
    const centre = svg.querySelector<SVGPathElement>(
      ".intro-road-lines__centre",
    )!;
    const fade = svg.querySelector<SVGLinearGradientElement>("linearGradient")!;
    const figures = Array.from(
      root.querySelectorAll<HTMLElement>(".intro-moment"),
    );
    const driver = { position: 0 };
    let viewport: RoadViewport = {
      width: stage.clientWidth,
      height: stage.clientHeight,
    };
    let roadScreens = 13,
      still = false;
    let published = { active: false, chapter: 0, settled: false };
    let mode: "road" | "opening" | "open" | "closing" = "road";
    let closing = false;
    let previousPosition = 0;
    let lockedPosition: number | null = null;
    let autoOpen: ((chapter: number) => void) | null = null;
    let alive = true;
    function render() {
      if (mode !== "road" && lockedPosition !== null)
        driver.position = lockedPosition;
      if (mode === "road" && autoOpen) {
        const stop = landingAutoEntry(
          previousPosition,
          driver.position,
          roadScreens,
        );
        if (stop) {
          gsap.killTweensOf(driver);
          driver.position = stop.position;
          lockedPosition = stop.position;
          mode = "opening";
          queueMicrotask(() => {
            if (alive) autoOpen?.(stop.chapter);
          });
        }
      }
      previousPosition = driver.position;
      const path = landingJourney(driver.position, roadScreens);
      const frame = landingRoadFrame(
        still ? 0 : path.road,
        still ? 0 : path.look,
        viewport,
      );
      svg.setAttribute("viewBox", `0 0 ${viewport.width} ${viewport.height}`);
      surface.setAttribute("d", frame.road.surface);
      edge.setAttribute("d", frame.road.edges);
      centre.setAttribute("d", frame.road.centre);
      fade.setAttribute("y1", String(frame.road.fadeStart));
      fade.setAttribute("y2", String(frame.road.fadeEnd));
      for (let i = 0; i < figures.length; i++) {
        const pose = frame.moments[i],
          node = figures[i];
        node.style.transform = `translate3d(${pose.x.toFixed(3)}px, ${pose.y.toFixed(3)}px, 0) scale(${pose.scale.toFixed(5)})`;
        node.style.visibility = pose.visible ? "visible" : "hidden";
        node.style.zIndex = String(pose.zIndex);
        node.dataset.depth = pose.depth.toFixed(3);
      }
      // The same road projection resumes between every sky visit.
      const active = still ? path.look > 0.5 : path.reveal > 0.05;
      const reveal = still ? Number(active) : path.reveal;
      ground.style.transform = "none";
      ground.style.visibility = still && active ? "hidden" : "visible";
      ground.inert = path.look > 0.2;
      skyPanel.style.opacity = String(reveal);
      skyPanel.style.visibility = active ? "visible" : "hidden";
      skyPanel.style.transform = "none";
      skyPanel.inert = !active || closing;
      skyPanel.setAttribute("aria-hidden", String(!active || closing));
      skyPanel.dataset.closing = String(closing);
      const copyFade = still ? 1 : Math.max(0, 1 - path.road / 0.14);
      copy.style.opacity = String(copyFade);
      copy.style.transform = `translateY(${(copyFade - 1) * 28}px)`;
      invite.style.opacity = String(1 - Math.min(1, path.look * 3));
      invite.inert = path.look > 0.2;
      progress.style.transform = `scaleX(${driver.position})`;
      stage.dataset.cameraDistance = frame.camera.distance.toFixed(3);
      stage.dataset.cameraYaw = frame.camera.yaw.toFixed(5);
      stage.dataset.skyLook = path.look.toFixed(4);
      stage.dataset.skyChapter = String(path.chapter);
      stage.dataset.skyState = mode;
      const settled = mode === "open";
      if (
        active !== published.active ||
        path.chapter !== published.chapter ||
        settled !== published.settled
      ) {
        published = { active, chapter: path.chapter, settled };
        setSky(published);
      }
    }
    function measure() {
      viewport = { width: stage.clientWidth, height: stage.clientHeight };
      roadScreens =
        parseFloat(
          getComputedStyle(journey!).getPropertyValue("--road-screens"),
        ) || 13;
      render();
    }
    stage.classList.add("intro-stage--projected");
    measure();
    let measuredJourneyHeight = journey.clientHeight,
      refreshFrame = 0;
    const observer = new ResizeObserver(() => {
      measure();
      if (journey.clientHeight !== measuredJourneyHeight) {
        measuredJourneyHeight = journey.clientHeight;
        cancelAnimationFrame(refreshFrame);
        refreshFrame = requestAnimationFrame(() => ScrollTrigger.refresh());
      }
    });
    observer.observe(stage);
    observer.observe(journey);
    const media = gsap.matchMedia();
    media.add(
      {
        motion: "(prefers-reduced-motion: no-preference)",
        still: "(prefers-reduced-motion: reduce)",
      },
      (context) => {
        still = !!context.conditions?.still;
        const trigger = ScrollTrigger.create({
          trigger: journey,
          start: "top top",
          end: "bottom bottom",
          onRefresh: measure,
          onUpdate: (self) => {
            if (mode !== "road") return;
            gsap.to(driver, {
              position: self.progress,
              duration: still ? 0 : 0.45 / 1.5,
              ease: "power1.out",
              overwrite: true,
              onUpdate: render,
            });
          },
        });
        let cameraTween: gsap.core.Tween | null = null;
        const htmlOverflow = document.documentElement.style.overflow;
        const bodyOverflow = document.body.style.overflow;
        const scrollBehaviour = document.documentElement.style.scrollBehavior;
        let locked = false;
        function lock() {
          if (locked) return;
          locked = true;
          gsap.killTweensOf(driver);
          document.documentElement.style.overflow = "hidden";
          document.body.style.overflow = "clip";
          document.documentElement.style.scrollBehavior = "auto";
        }
        function unlock() {
          if (!locked) return;
          locked = false;
          document.documentElement.style.overflow = htmlOverflow;
          document.body.style.overflow = bodyOverflow;
          document.documentElement.style.scrollBehavior = scrollBehaviour;
        }
        function seek(position: number) {
          if (mode !== "road") lockedPosition = position;
          window.scrollTo({
            top:
              window.scrollY +
              journey!.getBoundingClientRect().top +
              (journey!.clientHeight - stage.clientHeight) * position,
            behavior: "instant",
          });
          trigger.update();
          driver.position = position;
          render();
        }
        function openChapter(chapter: number, instant = false) {
          if (mode === "closing") return;
          cameraTween?.kill();
          mode = "opening";
          closing = false;
          lock();
          const track = landingOpeningTrack(chapter, roadScreens);
          seek(track.from);
          const camera = { position: track.from };
          cameraTween = gsap.to(camera, {
            position: track.to,
            duration: still || instant ? 0 : SKY_CAMERA_SECONDS,
            ease: "none",
            onUpdate: () => seek(camera.position),
            onComplete: () => {
              cameraTween = null;
              mode = "open";
              render();
            },
          });
        }
        autoOpen = openChapter;
        seekRef.current = openChapter;
        enterRef.current = () => {
          if (mode !== "road") return;
          openChapter(landingJourney(driver.position, roadScreens).chapter);
        };
        backRef.current = () => {
          if (mode !== "open") return;
          const chapter = published.chapter;
          const track = landingCloseTrack(chapter, roadScreens);
          mode = "closing";
          closing = true;
          seek(track.from);
          const camera = { position: track.from };
          cameraTween = gsap.to(camera, {
            position: track.to,
            duration: still ? 0 : SKY_CAMERA_SECONDS,
            ease: "none",
            onUpdate: () => seek(camera.position),
            onComplete: () => {
              cameraTween = null;
              // Resume beyond the virtual hold, never scroll through an intro.
              const position =
                chapter === 2
                  ? Math.max(0, track.to - 0.0001)
                  : Math.min(1, track.to + 0.0001);
              unlock();
              ScrollTrigger.refresh();
              seek(position);
              previousPosition = position;
              mode = "road";
              lockedPosition = null;
              closing = false;
              render();
              invite.focus({ preventScroll: true });
            },
          });
        };
        // Reading and interacting inside an intro cannot advance the road.
        const blockScroll = (event: Event) => {
          if (!locked) return;
          if (
            event.target instanceof Element &&
            event.target.closest(".site-menu")
          )
            return;
          if (event instanceof KeyboardEvent) {
            if (
              event.target instanceof HTMLInputElement ||
              event.target instanceof HTMLTextAreaElement ||
              event.target instanceof HTMLSelectElement
            )
              return;
            if (
              ![
                "ArrowUp",
                "ArrowDown",
                "PageUp",
                "PageDown",
                "Home",
                "End",
                " ",
              ].includes(event.key)
            )
              return;
            if (
              (event.key === " " || event.key === "Enter") &&
              event.target instanceof Element &&
              event.target.closest("button,a")
            )
              return;
          }
          if (event.cancelable) event.preventDefault();
        };
        window.addEventListener("wheel", blockScroll, { passive: false });
        window.addEventListener("touchmove", blockScroll, { passive: false });
        window.addEventListener("keydown", blockScroll);
        skipRef.current = () => {
          openChapter(0, true);
          requestAnimationFrame(() =>
            skyPanel
              .querySelector<HTMLButtonElement>("button")
              ?.focus({ preventScroll: true }),
          );
        };
        return () => {
          cameraTween?.kill();
          gsap.killTweensOf(driver);
          trigger.kill();
          autoOpen = null;
          closing = false;
          unlock();
          window.removeEventListener("wheel", blockScroll);
          window.removeEventListener("touchmove", blockScroll);
          window.removeEventListener("keydown", blockScroll);
          enterRef.current = null;
          seekRef.current = null;
          backRef.current = null;
          skipRef.current = null;
        };
      },
      root,
    );
    return () => {
      alive = false;
      observer.disconnect();
      cancelAnimationFrame(refreshFrame);
      media.revert();
      skipRef.current = null;
      seekRef.current = null;
      backRef.current = null;
      stage.classList.remove("intro-stage--projected");
      for (const key of [
        "cameraDistance",
        "cameraYaw",
        "skyLook",
        "skyChapter",
        "skyState",
      ])
        delete stage.dataset[key];
      for (const node of figures) {
        node.style.removeProperty("transform");
        node.style.removeProperty("visibility");
        node.style.removeProperty("z-index");
        delete node.dataset.depth;
      }
    };
  }, []);

  return (
    <main ref={rootRef} className="intro-experience">
      <a
        className="skip-link"
        href="#explore"
        onClick={(event) => {
          if (skipRef.current) {
            event.preventDefault();
            skipRef.current();
          }
        }}
      >
        Skip to explore
      </a>
      <WorldNav />
      <section
        ref={journeyRef}
        className="intro-journey"
        style={
          {
            "--sky-scroll-distance": `${(SKY_TOTAL_SCREENS * 100).toFixed(2)}svh`,
          } as CSSProperties
        }
        aria-label="A road through moments in history"
      >
        <div className="intro-stage">
          <div className="intro-ground">
            <svg
              className="intro-road-lines"
              viewBox="0 0 1280 720"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient
                  id={`${fadeId}-gradient`}
                  x1="0"
                  x2="0"
                  y1={initial.road.fadeStart}
                  y2={initial.road.fadeEnd}
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0" stopColor="white" stopOpacity="0" />
                  <stop offset="1" stopColor="white" />
                </linearGradient>
                <mask
                  id={fadeId}
                  x="0"
                  y="0"
                  width="100%"
                  height="100%"
                  maskUnits="userSpaceOnUse"
                >
                  <rect
                    width="100%"
                    height="100%"
                    fill={`url(#${fadeId}-gradient)`}
                  />
                </mask>
              </defs>
              <g mask={`url(#${fadeId})`}>
                <path
                  className="intro-road-lines__surface"
                  d={initial.road.surface}
                />
                <path
                  className="intro-road-lines__edge"
                  d={initial.road.edges}
                />
                <path
                  className="intro-road-lines__centre"
                  d={initial.road.centre}
                />
              </g>
            </svg>
            <div className="intro-copy">
              <p>People · moments · ideas</p>
              <h1>Walk through history.</h1>
              <span>Scroll to enter</span>
            </div>
            <div className="intro-moments">
              {moments.map((moment) => (
                <figure
                  key={moment.id}
                  className={`intro-moment ${moment.className}`}
                >
                  <Image
                    src={moment.src}
                    alt={moment.alt}
                    loading="eager"
                    fill
                    sizes="(max-width: 700px) 70vw, 42vw"
                  />
                </figure>
              ))}
            </div>
          </div>
          <button
            className="intro-look-invite"
            onClick={() => enterRef.current?.()}
          >
            Meet Educated
          </button>
          <div id="explore" className="intro-sky" aria-hidden="true" inert>
            <LandingSky
              chapter={sky.chapter}
              active={sky.active}
              settled={sky.settled}
              onBack={() => backRef.current?.()}
            />
          </div>
          <div className="intro-progress" aria-hidden="true">
            <span />
          </div>
        </div>
      </section>
    </main>
  );
}
