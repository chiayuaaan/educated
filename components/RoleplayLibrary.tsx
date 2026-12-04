"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { WorldNav } from "./WorldNav";
import { BrandLogo } from "./BrandLogo";
import { useRoleplay } from "./useRoleplay";
import {
  dunkirkStory,
  historicalSources,
  roleplayImages,
} from "@/content/roleplay";

export function HistoricalSources() {
  return (
    <section className="rp-sources" id="historical-record">
      <p className="rp-kicker">The record behind the story</p>
      <h2>History, and its limits.</h2>
      <p>
        Operation Dynamo and the wider campaign are documented. Daniel, his
        companions, their dialogue, individual routes and every ending are
        fictional. The images are AI-generated reconstructions, never archival
        photographs. A simulated outcome is a possibility within this story, not
        a prediction about what you—or a real soldier—would have done.
      </p>
      <div>
        {historicalSources.map((source) => (
          <a key={source.id} href={source.url} target="_blank" rel="noreferrer">
            <span>{source.publisher}</span>
            <strong>{source.title} ↗</strong>
            <small>{source.note}</small>
          </a>
        ))}
      </div>
    </section>
  );
}
export function RoleplayLibrary() {
  const { run, ready } = useRoleplay();
  const started = ready && run.decisions.length > 0;
  const complete = !!dunkirkStory.scenes[run.scene].ending;
  return (
    <main className="rp-page">
      <WorldNav current="roleplay" />
      <div className="rp-container">
        <header className="rp-library-heading">
          <div>
            <p className="rp-kicker">
              Historical role-play · The experience collection
            </p>
            <h1>
              Step into a life.
              <br />
              <em>Not just a date.</em>
            </h1>
          </div>
          <p>
            Be there for the small decisions.
            <br />
            Meet the people who live with them.
          </p>
        </header>
        <article className="rp-feature">
          <Link
            className="rp-feature-image"
            href="/roleplay/dunkirk"
            aria-label="Discover The road to Dunkirk"
          >
            <img
              src={roleplayImages.beach.src}
              alt={roleplayImages.beach.alt}
              fetchPriority="high"
            />
            <span className="rp-image-caption">
              01 / An ordinary soldier, an extraordinary uncertainty
            </span>
            <span className="rp-round-arrow" aria-hidden="true">
              ↗
            </span>
          </Link>
          <div className="rp-feature-copy">
            <p className="rp-kicker">
              World War II · France · 26 May – 2 June 1940
            </p>
            <h2>
              The road
              <br />
              to Dunkirk.
            </h2>
            <p>
              The coast is somewhere ahead. Your section is tired. Every promise
              has a cost. Live a fictional soldier’s journey through a
              documented moment in history.
            </p>
            <dl className="rp-facts">
              <div>
                <dt>Perspective</dt>
                <dd>First person</dd>
              </div>
              <div>
                <dt>Experience</dt>
                <dd>25–40 minutes · play at your pace</dd>
              </div>
              <div>
                <dt>Possibilities</dt>
                <dd>5 chapters · 9 different endings</dd>
              </div>
            </dl>
            <div className="rp-actions">
              <Link className="rp-button" href="/roleplay/dunkirk">
                Before you begin <span>↗</span>
              </Link>
              {started && (
                <Link
                  className="rp-text-link"
                  href={
                    complete
                      ? "/roleplay/dunkirk/debrief"
                      : "/roleplay/dunkirk/play"
                  }
                >
                  {complete ? "Revisit your journey" : "Continue your journey"}{" "}
                  ↗
                </Link>
              )}
            </div>
            {started && (
              <p className="rp-small">
                Your place: {dunkirkStory.scenes[run.scene].title}. Saved on
                this browser.
              </p>
            )}
          </div>
        </article>
        <section className="rp-library-foot">
          <span>One life. Different possibilities.</span>
          <p>
            No combat scores, no right-answer path. Observe, listen and decide.
            Your journal follows the choices you make.
          </p>
          <a className="rp-text-link" href="#historical-record">
            What is real? ↘
          </a>
        </section>
        <HistoricalSources />
      </div>
    </main>
  );
}
export function RoleplayIntroduction() {
  const introduction = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0),
    [openingLine, setOpeningLine] = useState(0);
  const { run, ready } = useRoleplay();
  useEffect(() => {
    if (step === 1)
      introduction.current?.scrollIntoView?.({
        block: "start",
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  }, [step]);
  useEffect(() => {
    if (step !== 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOpeningLine(2);
      return;
    }
    const a = setTimeout(() => setOpeningLine(1), 1100),
      b = setTimeout(() => setOpeningLine(2), 2500);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [step]);
  if (step === 2)
    return (
      <main className="rp-opening">
        <img src={roleplayImages.road.src} alt={roleplayImages.road.alt} />
        <div className="rp-opening-shade" />
        <header>
          <Link href="/" className="rp-scene-brand" aria-label="Educated home">
            <BrandLogo light />
          </Link>
          <Link href="/roleplay/dunkirk/play">Skip opening ↗</Link>
        </header>
        <div className="rp-opening-copy">
          <p className="rp-kicker">26 May 1940 · Outside Bergues, France</p>
          <h1>You are here.</h1>
          <p>
            The road is not empty.
            <br />
            <span className={openingLine >= 1 ? "is-visible" : ""}>
              You are one of the people on it.
            </span>
          </p>
          <Link
            className={`rp-button rp-button--light ${openingLine >= 2 ? "is-visible" : ""}`}
            href="/roleplay/dunkirk/play"
          >
            Take the first step <span>→</span>
          </Link>
        </div>
        <footer>
          Fictional characters · Documented historical setting · AI-generated
          imagery
        </footer>
      </main>
    );
  return (
    <main className="rp-page">
      <WorldNav current="roleplay" />
      <div className="rp-container">
        <Link className="rp-text-link" href="/roleplay">
          ← The experience collection
        </Link>
        <nav className="rp-step-nav" aria-label="Before you begin">
          <button
            aria-current={step === 0 ? "step" : undefined}
            onClick={() => setStep(0)}
          >
            01 The moment
          </button>
          <button
            aria-current={step === 1 ? "step" : undefined}
            onClick={() => setStep(1)}
          >
            02 Your place in it
          </button>
        </nav>
        <section ref={introduction} className="rp-introduction" key={step}>
          <div className="rp-introduction-image">
            <img
              src={roleplayImages[step === 0 ? "beach" : "billet"].src}
              alt={roleplayImages[step === 0 ? "beach" : "billet"].alt}
              fetchPriority="high"
            />
            <span>
              {step === 0
                ? "Dunkirk, northern France · 1940"
                : "An ordinary life, temporarily far from home"}
            </span>
          </div>
          <div className="rp-introduction-copy">
            <p className="rp-kicker">
              {step === 0
                ? "01 / Before the first step"
                : "02 / The person you become"}
            </p>
            <h1>
              {step === 0 ? (
                <>
                  The sea is
                  <br />
                  not safety.
                </>
              ) : (
                <>
                  Private
                  <br />
                  Daniel Reed.
                </>
              )}
            </h1>
            {step === 0 ? (
              <>
                <p>
                  By late May 1940, Allied forces are retreating toward Dunkirk.
                  Operation Dynamo, the evacuation across the Channel, begins on
                  26 May. You do not know how many people will get away.
                </p>
                <p>
                  You begin outside Bergues with a tired British section. Orders
                  change. People need help. Your choices shape one imagined life
                  within these circumstances.
                </p>
                <div className="rp-content-note">
                  <strong>Before entering</strong>
                  <p>
                    This story includes fear, injury, death, separation and
                    captivity, without graphic violence. You can pause, hide the
                    interface or leave at any time. There are no timed
                    decisions.
                  </p>
                </div>
                <button className="rp-button" onClick={() => setStep(1)}>
                  Meet Daniel <span>→</span>
                </button>
              </>
            ) : (
              <>
                <dl className="rp-character-facts">
                  <div>
                    <dt>Age / rank</dt>
                    <dd>24 · Private</dd>
                  </div>
                  <div>
                    <dt>Before the war</dt>
                    <dd>Railway porter, Leeds</dd>
                  </div>
                  <div>
                    <dt>At home</dt>
                    <dd>Elsie, his younger sister</dd>
                  </div>
                  <div>
                    <dt>With him</dt>
                    <dd>Tom Ellis, a fellow private</dd>
                  </div>
                </dl>
                <p>
                  You enlisted believing steady work and duty could fit
                  together. Now you are carrying a pack, an unfinished letter
                  and orders you only partly understand.
                </p>
                <p>
                  You are an ordinary soldier with limited authority. You will
                  not know everything before deciding. Nobody here does.
                </p>
                <p className="rp-small">
                  Daniel and every recurring character are fictional.
                  Conversations respond to your decisions. Dialogue and
                  character interactions are fictional.
                </p>
                <button
                  className="rp-button"
                  onClick={() => {
                    setOpeningLine(0);
                    setStep(2);
                  }}
                >
                  Enter the story <span>→</span>
                </button>
              </>
            )}
            {ready && run.decisions.length > 0 && (
              <Link
                className="rp-text-link rp-resume-link"
                href={
                  dunkirkStory.scenes[run.scene].ending
                    ? "/roleplay/dunkirk/debrief"
                    : "/roleplay/dunkirk/play"
                }
              >
                Your saved journey is waiting ↗
              </Link>
            )}
          </div>
        </section>
        <HistoricalSources />
      </div>
    </main>
  );
}
