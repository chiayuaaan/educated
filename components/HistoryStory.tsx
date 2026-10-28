"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { WorldNav } from "./WorldNav";
import Image from "next/image";
import {
  historicalMoments,
  storyChapters,
  type HistoricalMoment,
} from "@/content/discovery";
import { discoveryQuery, type DiscoverySelection } from "@/lib/discovery";

function ArchivePhoto({
  moment,
  onClose,
}: {
  moment: HistoricalMoment;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const apollo = moment.slug === "apollo-11";
  useEffect(() => {
    const prior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.current?.showModal();
    return () => {
      document.body.style.overflow = prior;
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className="atlas-photo-dialog"
      aria-label="Archive photograph"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}
    >
      <button
        autoFocus
        onClick={() => dialog.current?.close()}
        aria-label="Close archive photograph"
      >
        Close ×
      </button>
      <Image
        src={moment.image}
        alt={moment.alt}
        width={apollo ? 1450 : 400}
        height={apollo ? 1500 : 261}
      />
      <p>{moment.imageCredit}</p>
    </dialog>
  );
}

export function HistoryStory({
  moment,
  selection,
}: {
  moment: HistoricalMoment;
  selection: DiscoverySelection;
}) {
  const [chapter, setChapter] = useState(0);
  const [printed, setPrinted] = useState(false);
  const [inspecting, setInspecting] = useState(false);
  const apollo = moment.slug === "apollo-11";
  const chapters = storyChapters[apollo ? "apollo-11" : "gutenberg-press"];
  const current = chapters[chapter];
  const other = historicalMoments.find(
    (item) => item.fullStory && item.slug !== moment.slug,
  )!;
  const query = discoveryQuery(selection);

  return (
    <main className={`atlas-story ${apollo ? "is-apollo" : "is-print"}`}>
      <WorldNav inline current="discover" />
      <div className="atlas-story__nav atlas-story__nav--context">
        <Link href={`/discover/results?${query}#${moment.slug}`}>
          ← Your timeline
        </Link>
        <span>{apollo ? "02" : "01"} / FIELD STUDY</span>
      </div>
      <div className="atlas-story__intro">
        <p className="atlas-eyebrow">
          {moment.kind} · {moment.place} · {moment.date}
        </p>
        <h1>
          {apollo ? (
            <>
              A small step.
              <br />
              <em>An enormous possibility.</em>
            </>
          ) : (
            <>
              Small letters.
              <br />
              <em>A world of possibility.</em>
            </>
          )}
        </h1>
        <p>{moment.summary}</p>
      </div>
      <section
        className="atlas-story__study"
        aria-label={`${moment.title} interactive study`}
      >
        <div className="atlas-story__visual">
          {apollo ? (
            <div className={`atlas-lunar-study phase-${chapter}`}>
              <div className="atlas-lunar-study__orbit" aria-hidden="true">
                <span className="atlas-orbit-earth">E</span>
                <span className="atlas-orbit-moon">M</span>
                <span className="atlas-orbit-craft">◇</span>
              </div>
              <button
                className="atlas-archive-photo"
                onClick={() => setInspecting(true)}
                aria-label="Inspect the Apollo 11 archive photograph"
              >
                <Image
                  src={moment.image}
                  alt={moment.alt}
                  width={1450}
                  height={1500}
                  priority
                />
                <span>
                  NASA ARCHIVE / AS11-40-5875 <span>⤢</span>
                </span>
              </button>
              <div className="atlas-lunar-study__caption">
                <span>EARTH → MOON → EARTH</span>
                <span>16—24 JULY 1969</span>
              </div>
            </div>
          ) : (
            <div className="atlas-print-study">
              <svg
                viewBox="0 0 620 490"
                className={`atlas-press ${printed ? "has-printed" : ""}`}
                role="img"
                aria-label="An interactive schematic showing reusable metal type, a sheet of paper and the pressing mechanism. Not a reconstruction of a specific historical press."
              >
                <g
                  className="atlas-press__structure"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                >
                  <path d="M120 426V86H472V426M96 426H496M110 86H484V65H110ZM120 128H472M146 426V142M446 142V426M121 366H472M173 366L154 426M420 366L439 426" />
                  <path d="M300 86V142M282 86V142M280 97H302M280 110H302M280 123H302M291 142V178M241 178H352V193H241Z" />
                  <path d="M300 144L398 119M393 111L401 126" />
                  <path d="M170 323H423L448 350H147ZM172 323V296H420V323M147 350V363H448V350" />
                </g>
                <g className="atlas-press__platen">
                  <path
                    d="M215 193H376V211H215Z"
                    fill="#a58c61"
                    stroke="#6e624d"
                  />
                  <path
                    d="M231 211H360V222H231Z"
                    fill="#d8cfb9"
                    stroke="#6e624d"
                  />
                </g>
                <g className="atlas-press__page">
                  <path
                    d="M191 246L382 231L414 289L219 308Z"
                    fill="#fffef6"
                    stroke="#9c9586"
                  />
                  <g className="atlas-press__ink" fill="#353930">
                    <text
                      x="231"
                      y="263"
                      fontFamily="Georgia,serif"
                      fontSize="17"
                      transform="rotate(-5 231 263)"
                    >
                      Ideas travel.
                    </text>
                    <path
                      d="M237 276L376 264M243 284L381 272"
                      stroke="currentColor"
                      strokeWidth="1"
                    />
                  </g>
                </g>
                <g
                  className="atlas-press__types"
                  fill="#ebe7dd"
                  stroke="#7b796e"
                >
                  <path d="M78 348L118 339L144 368L104 377ZM87 370V391L104 402L144 391V368M104 377V402" />
                  <text
                    x="101"
                    y="366"
                    fontFamily="Georgia,serif"
                    fontSize="22"
                    fill="#6a5842"
                    stroke="none"
                    transform="rotate(-12 101 366)"
                  >
                    a
                  </text>
                  <path d="M454 386L489 378L511 403L476 411ZM454 386V409L476 424L511 416V403M476 411V424" />
                  <text
                    x="473"
                    y="403"
                    fontFamily="Georgia,serif"
                    fontSize="19"
                    fill="#6a5842"
                    stroke="none"
                    transform="rotate(-12 473 403)"
                  >
                    g
                  </text>
                </g>
                <g
                  className="atlas-press__annotation"
                  fill="#8d8e81"
                  fontSize="9"
                  letterSpacing="2"
                >
                  <text x="20" y="176">
                    PRESSURE
                  </text>
                  <path d="M95 172H203L228 190" fill="none" stroke="#c5c5b9" />
                  <text x="450" y="256">
                    PAPER
                  </text>
                  <path d="M439 252H405" stroke="#c5c5b9" />
                  <text x="30" y="440">
                    REUSABLE TYPE
                  </text>
                </g>
              </svg>
              <button
                className="atlas-impression-button"
                onClick={() => {
                  setPrinted((value) => !value);
                  if (!printed) setChapter(1);
                }}
              >
                {printed ? "Reset the press ↶" : "Pull an impression ↓"}
              </button>
              <span className="atlas-print-study__status" aria-live="polite">
                {printed
                  ? "One composition. Many impressions."
                  : "Try the mechanism. Follow the idea."}
              </span>
            </div>
          )}
        </div>
        <div className="atlas-story__notes">
          <p className="atlas-eyebrow">THREE WAYS INTO THE STORY</p>
          <div
            className="atlas-story__chapters"
            role="group"
            aria-label="Choose a chapter"
          >
            {chapters.map((item, index) => (
              <button
                key={item.date}
                aria-pressed={chapter === index}
                aria-label={`Chapter ${index + 1}: ${item.title}`}
                onClick={() => setChapter(index)}
              >
                <span>{String(index + 1).padStart(2, "0")}</span>
                <i />
              </button>
            ))}
          </div>
          <div className="atlas-story__chapter" key={chapter}>
            <span className="atlas-eyebrow">{current.date}</span>
            <h2>{current.title}</h2>
            <p>{current.text}</p>
          </div>
          <button
            className="atlas-text-link"
            onClick={() => setChapter((value) => (value + 1) % chapters.length)}
          >
            {chapter === 2 ? "Start again" : "Follow the next moment"}
            <span>→</span>
          </button>
          <div className="atlas-story__fact">
            <span className="atlas-eyebrow">A CLOSER LOOK</span>
            <p>
              {apollo
                ? "The globe marks the Florida launch site. The Moon landing happened at Tranquility Base—not in the United States."
                : "Not the world’s first printing. East Asian printers used woodblocks and movable type long before Gutenberg’s workshop."}
            </p>
          </div>
        </div>
      </section>
      <section className="atlas-story__archive">
        <div>
          <span className="atlas-eyebrow">THE RECORD BEHIND THE STORY</span>
          <h2>Keep looking.</h2>
          <p>{moment.detail}</p>
          <a href={moment.source.url} target="_blank" rel="noreferrer">
            {moment.source.name} ↗
          </a>
          {apollo && (
            <a
              href="https://www.nasa.gov/history/apollo-11-mission-overview/"
              target="_blank"
              rel="noreferrer"
            >
              NASA · Mission chronology ↗
            </a>
          )}
          {!apollo && (
            <a
              href="https://www.mainz.de/en/microsite/gutenberg-museum/Forschung_Sammlung_/Gutenberg_Bibeln"
              target="_blank"
              rel="noreferrer"
            >
              Gutenberg Museum · The Gutenberg Bibles ↗
            </a>
          )}
        </div>
        {!apollo ? (
          <button
            className="atlas-bible-photo"
            onClick={() => setInspecting(true)}
            aria-label="Inspect the original Gutenberg Bible photograph"
          >
            <Image
              src={moment.image}
              alt={moment.alt}
              width={400}
              height={261}
            />
            <span>
              {moment.imageCredit} <span>⤢</span>
            </span>
          </button>
        ) : (
          <div className="atlas-mission-facts">
            <div>
              <strong>3</strong>
              <span>CREW MEMBERS</span>
            </div>
            <div>
              <strong>8</strong>
              <span>DAYS, APPROXIMATELY</span>
            </div>
            <div>
              <strong>1</strong>
              <span>NEW PERSPECTIVE</span>
            </div>
          </div>
        )}
      </section>
      <footer className="atlas-story__next">
        <span className="atlas-eyebrow">ANOTHER CONNECTION</span>
        <Link href={`${other.href}?${query}`}>
          <span>{other.title}</span>
          <span>↗</span>
        </Link>
        <Link
          className="atlas-back"
          href={`/events/${apollo ? "apollo-11" : "gutenberg-workshop"}`}
        >
          Step inside this scene ↗
        </Link>
        <Link className="atlas-back" href={`/discover/results?${query}`}>
          ← Return to your timeline
        </Link>
      </footer>
      {inspecting && (
        <ArchivePhoto moment={moment} onClose={() => setInspecting(false)} />
      )}
    </main>
  );
}
