"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { WorldNav } from "./WorldNav";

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

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    if (!rootRef.current || !journeyRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.set(".intro-moment", {
        opacity: 1,
        scale: 1,
        xPercent: 0,
        yPercent: 0,
      });
      gsap.set(".intro-arrival", {
        opacity: 0,
        y: 24,
        pointerEvents: "none",
      });

      gsap
        .timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: journeyRef.current,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.65,
          },
        })
        .to(".intro-copy", { opacity: 0, y: -28, duration: 0.14 }, 0)
        .to(
          ".intro-road-lines",
          {
            scale: 1.34,
            yPercent: 10,
            "--road-offset": "-180px",
            duration: 1,
          },
          0,
        )
        .to(
          ".intro-moment--newton",
          {
            scale: 2.35,
            xPercent: -118,
            yPercent: 48,
            duration: 0.32,
          },
          0,
        )
        .to(".intro-moment--newton", { opacity: 0, duration: 0.035 }, 0.29)
        .to(
          ".intro-moment--curie",
          {
            scale: 2.25,
            xPercent: 122,
            yPercent: 48,
            duration: 0.36,
          },
          0.08,
        )
        .to(".intro-moment--curie", { opacity: 0, duration: 0.04 }, 0.4)
        .to(
          ".intro-moment--moon",
          {
            scale: 3.15,
            xPercent: -142,
            yPercent: 112,
            duration: 0.48,
          },
          0.2,
        )
        .to(".intro-moment--moon", { opacity: 0, duration: 0.045 }, 0.64)
        .to(
          ".intro-moment--iwo",
          {
            scale: 3.05,
            xPercent: 138,
            yPercent: 108,
            duration: 0.49,
          },
          0.3,
        )
        .to(".intro-moment--iwo", { opacity: 0, duration: 0.045 }, 0.75)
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
    }, rootRef);
    return () => ctx.revert();
  }, []);

  return (
    <main ref={rootRef} className="intro-experience">
      <a className="skip-link" href="#explore">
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
            viewBox="0 0 1000 720"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              className="intro-road-lines__surface"
              d="M 500 204 C 430 260 470 325 405 375 C 350 425 450 505 315 570 C 240 610 195 668 150 720 L 850 720 C 760 665 600 625 625 570 C 650 500 515 430 548 380 C 580 330 520 265 500 204 Z"
            />
            <path
              className="intro-road-lines__edge"
              d="M 500 204 C 430 260 470 325 405 375 C 350 425 450 505 315 570 C 240 610 195 668 150 720 M 500 204 C 520 265 580 330 548 380 C 515 430 650 500 625 570 C 600 625 760 665 850 720"
            />
            <path
              className="intro-road-lines__centre"
              d="M 510 710 C 410 625 515 560 468 500 C 422 442 555 392 492 337 C 455 302 520 250 500 218"
            />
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
