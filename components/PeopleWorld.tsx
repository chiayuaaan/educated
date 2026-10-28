"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { WorldNav } from "./WorldNav";
import { RoomBackdrop, type RoomKind } from "./RoomBackdrop";
import { GroupDiscussionPicker } from "./GroupDiscussionPicker";
import { useLearning } from "./LearningProvider";
import { rewardUnlocked } from "@/lib/learning";

type Person = { name: string; href?: string };
type Room = {
  name: string;
  short: string;
  image: string;
  background: RoomKind;
  alt: string;
  tone: string;
  people: Person[];
};

const rooms: Room[] = [
  {
    name: "Politicians",
    short: "Politics",
    image: "/illustrations/politicians-zine-v2.png",
    background: "politics",
    alt: "Nelson Mandela, Donald Trump and Adolf Hitler in a stylised educational discussion around a tall table",
    tone: "ember",
    people: [
      { name: "Nelson Mandela" },
      { name: "Donald Trump", href: "/people/donald-trump" },
      { name: "Adolf Hitler" },
    ],
  },
  {
    name: "Scientists & inventors",
    short: "Science",
    image: "/illustrations/scientists-zine-v2.png",
    background: "science",
    alt: "Marie Curie, Albert Einstein and Isaac Newton talking around a laboratory table",
    tone: "blue",
    people: [
      { name: "Marie Curie", href: "/people/marie-curie" },
      { name: "Albert Einstein" },
      { name: "Isaac Newton", href: "/people/isaac-newton" },
    ],
  },
  {
    name: "Ideas & philosophy",
    short: "Ideas",
    image: "/illustrations/ideas-zine-v2.png",
    background: "ideas",
    alt: "Confucius, Hypatia and Rumi exchanging ideas around a reading table",
    tone: "sage",
    people: [{ name: "Confucius" }, { name: "Hypatia" }, { name: "Rumi" }],
  },
  {
    name: "Artists & observers",
    short: "Artists",
    image: "/illustrations/artists-zine-v2.png",
    background: "artists",
    alt: "Vincent van Gogh, Frida Kahlo and Leonardo da Vinci talking around an artist table",
    tone: "rose",
    people: [
      { name: "Vincent van Gogh" },
      { name: "Frida Kahlo" },
      { name: "Leonardo da Vinci" },
    ],
  },
];

export function PeopleWorld({ openGroup = false }: { openGroup?: boolean }) {
  const { state } = useLearning();
  const rootRef = useRef<HTMLElement>(null);
  const chapterRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeRoom, setActiveRoom] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [groupOpen, setGroupOpen] = useState(openGroup);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    if (!rootRef.current || !chapterRef.current || !trackRef.current) return;
    const roomElements = Array.from(
      trackRef.current.querySelectorAll<HTMLElement>(".people-room"),
    );
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const mobile = window.matchMedia("(max-width: 760px)").matches;

    if (mobile || reducedMotion) {
      const observer = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
          if (!visible) return;
          setActiveRoom(roomElements.indexOf(visible.target as HTMLElement));
        },
        { threshold: [0.35, 0.6, 0.85] },
      );
      roomElements.forEach((room) => observer.observe(room));
      return () => observer.disconnect();
    }

    const chapter = chapterRef.current;
    const track = trackRef.current;
    const ctx = gsap.context(() => {
      const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
      gsap.to(track, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: chapter,
          start: "top top",
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 0.75,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const roomPosition = self.progress * (rooms.length - 1);
            setActiveRoom(Math.min(rooms.length - 1, Math.round(roomPosition)));
            roomElements.forEach((room, index) => {
              const offset = roomPosition - index;
              gsap.set(room.querySelector(".people-room__set"), {
                x: offset * 18,
                scale: 1.025,
              });
              gsap.set(room.querySelector(".people-room__art"), {
                x: offset * 15,
                scale: 0.82,
              });
              gsap.set(room.querySelector(".people-room__foreground"), {
                x: offset * -25,
              });
            });
          },
        },
      });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  function notReady(name: string) {
    setNotice(`${name}'s room is being prepared.`);
    window.setTimeout(() => setNotice(null), 1800);
  }

  return (
    <main ref={rootRef} className="people-world">
      <a className="skip-link" href="#people-rooms">
        Skip to people
      </a>
      <WorldNav current="people" />
      <section
        ref={chapterRef}
        id="people-rooms"
        className="people-world__chapter"
        aria-label="Notable people rooms"
      >
        <div ref={trackRef} className="people-world__track">
          {rooms.map((room, roomIndex) => (
            <article
              key={room.name}
              className={`people-room people-room--${room.tone} ${roomIndex === activeRoom ? "is-active" : ""}`}
              aria-labelledby={`room-${roomIndex}`}
            >
              <div className="people-room__set" aria-hidden="true">
                <RoomBackdrop kind={room.background} />
              </div>
              <Image
                className="people-room__art"
                src={room.image}
                alt={room.alt}
                fill
                sizes="100vw"
                loading="eager"
              />
              <div className="people-room__reactions" aria-hidden="true">
                <i />
                <i />
                <i />
              </div>
              <div className="people-room__light" aria-hidden="true" />
              <header className="people-room__label">
                <span>{String(roomIndex + 1).padStart(2, "0")}</span>
                <h1 id={`room-${roomIndex}`}>{room.name}</h1>
              </header>
              <div
                className="people-room__hotspots"
                aria-label={`People in ${room.name}`}
              >
                {room.people.map((person, personIndex) => {
                  const className = `people-hotspot people-hotspot--${personIndex + 1}`;
                  return person.href ? (
                    <Link
                      key={person.name}
                      href={
                        person.name === "Isaac Newton" &&
                        !rewardUnlocked(state, "newton-study")
                          ? "/collection?focus=newton-study"
                          : person.href
                      }
                      className={className}
                      aria-label={
                        person.name === "Isaac Newton" &&
                        !rewardUnlocked(state, "newton-study")
                          ? "Unlock Isaac Newton’s study"
                          : `Meet ${person.name}`
                      }
                    >
                      <span>
                        {person.name}
                        {person.name === "Isaac Newton" &&
                          !rewardUnlocked(state, "newton-study") && (
                            <small className="people-unlock-label">
                              {" "}
                              · Unlock study ◇25
                            </small>
                          )}
                      </span>
                    </Link>
                  ) : (
                    <button
                      key={person.name}
                      type="button"
                      className={className}
                      onClick={() => notReady(person.name)}
                      aria-label={`${person.name}, profile coming later`}
                    >
                      <span>{person.name}</span>
                    </button>
                  );
                })}
              </div>
              <div
                className={`people-room__foreground people-room__foreground--${room.tone}`}
                aria-hidden="true"
              >
                <i />
                <i />
                <i />
              </div>
            </article>
          ))}
        </div>
        <nav
          className="people-world__rail"
          aria-label={`Room ${activeRoom + 1} of ${rooms.length}`}
        >
          <span>{rooms[activeRoom].short}</span>
          <div>
            {rooms.map((room, index) => (
              <i
                key={room.name}
                className={index === activeRoom ? "is-active" : ""}
              />
            ))}
          </div>
          <small>Scroll</small>
        </nav>
      </section>
      {notice && (
        <div className="people-world__notice" role="status">
          {notice}
        </div>
      )}
      {groupOpen && (
        <GroupDiscussionPicker onClose={() => setGroupOpen(false)} />
      )}
    </main>
  );
}
