"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { WorldNav } from "./WorldNav";
import { roadFrame, type RoadViewport } from "@/lib/road-walk";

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
  const fadeId = `road-distance-${useId().replace(/:/g, "")}`;
  const initial = roadFrame(0, { width: 1280, height: 720 });

  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const root = rootRef.current,
      journey = journeyRef.current;
    if (!root || !journey) return;
    const stage = root.querySelector<HTMLElement>(".intro-stage")!;
    const svg = root.querySelector<SVGSVGElement>(".intro-road-lines")!;
    const surface = svg.querySelector<SVGPathElement>(
      ".intro-road-lines__surface",
    )!;
    const edge = svg.querySelector<SVGPathElement>(".intro-road-lines__edge")!;
    const centre = svg.querySelector<SVGPathElement>(
      ".intro-road-lines__centre",
    )!;
    const fade = svg.querySelector<SVGLinearGradientElement>("linearGradient")!;
    const arrival = root.querySelector<HTMLElement>(".intro-arrival")!;
    const figures = Array.from(
      root.querySelectorAll<HTMLElement>(".intro-moment"),
    );
    const driver = { progress: 0 };
    let viewport: RoadViewport = {
      width: stage.clientWidth,
      height: stage.clientHeight,
    };
    function render() {
      const frame = roadFrame(driver.progress, viewport);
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
      stage.dataset.cameraDistance = frame.camera.distance.toFixed(3);
      stage.dataset.cameraYaw = frame.camera.yaw.toFixed(5);
    }
    function measure() {
      viewport = { width: stage.clientWidth, height: stage.clientHeight };
      render();
    }
    stage.classList.add("intro-stage--projected");
    render();
    let measuredJourneyHeight = journey.clientHeight;
    let refreshFrame = 0;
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
        driver.progress = 0;
        render();
        if (context.conditions?.still) {
          gsap.set(arrival, { opacity: 1, y: 0, pointerEvents: "auto" });
          arrival.inert = false;
          skipRef.current = null;
          return;
        }
        gsap.set(arrival, { opacity: 0, y: 24, pointerEvents: "none" });
        arrival.inert = true;
        const timeline = gsap
          .timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: journey,
              start: "top top",
              end: "bottom bottom",
              scrub: 0.45,
              invalidateOnRefresh: true,
              onRefresh: measure,
            },
          })
          .to(".intro-copy", { opacity: 0, y: -28, duration: 0.14 }, 0)
          .to(
            driver,
            {
              progress: 1,
              duration: 1,
              onUpdate: () => {
                render();
                arrival.inert = driver.progress < 0.9;
              },
            },
            0,
          )
          .to(".intro-progress span", { scaleX: 1, duration: 0.9 }, 0)
          .to(
            ".intro-arrival",
            {
              opacity: 1,
              y: 0,
              pointerEvents: "auto",
              duration: 0.075,
            },
            0.9,
          );
        skipRef.current = () => {
          const trigger = timeline.scrollTrigger;
          if (!trigger) return;
          window.scrollTo({ top: trigger.end, behavior: "instant" });
          timeline.progress(1);
          trigger.getTween()?.progress(1);
          arrival.inert = false;
          arrival
            .querySelector<HTMLAnchorElement>("a")
            ?.focus({ preventScroll: true });
        };
        return () => {
          skipRef.current = null;
        };
      },
      root,
    );
    return () => {
      observer.disconnect();
      cancelAnimationFrame(refreshFrame);
      media.revert();
      skipRef.current = null;
      stage.classList.remove("intro-stage--projected");
      delete stage.dataset.cameraDistance;
      delete stage.dataset.cameraYaw;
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
        aria-label="A road through moments in history"
      >
        <div className="intro-stage">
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
              <path className="intro-road-lines__edge" d={initial.road.edges} />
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
          <div id="explore" className="intro-arrival">
            <p>The road opens into rooms of remarkable lives.</p>
            <Link href="/people">
              Explore people <span>→</span>
            </Link>
          </div>
          <div className="intro-progress" aria-hidden="true">
            <span />
          </div>
        </div>
      </section>
    </main>
  );
}
