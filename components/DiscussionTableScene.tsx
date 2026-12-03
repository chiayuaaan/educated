"use client";

import { useEffect, useRef, useState } from "react";
import {
  getDiscussionParticipant,
  type ParticipantId,
} from "@/content/discussion";
import { projectTablePoint, tableSeats } from "@/lib/discussion";
import { DiscussionPortrait } from "./DiscussionPortrait";
import { VoiceReply } from "./VoiceControls";

export type TableLine = {
  id: string;
  speaker: ParticipantId | "user";
  content: string;
  emotion?: string;
  sourceIds?: string[];
  mode?: "live" | "demo";
};
type Camera = { yaw: number; pitch: number };
type FocusSeat = { id: ParticipantId; nonce: number; force?: boolean } | null;

function TableProp({ kind }: { kind: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      aria-hidden="true"
      className={`discussion-table-prop discussion-table-prop--${kind}`}
    >
      <ellipse cx="60" cy="106" rx="37" ry="7" fill="#4f2d1822" />
      {kind === "wine" ? (
        <>
          <path
            d="M35 18H85L82 54Q78 75 60 76Q42 75 38 54Z"
            fill="#fff8ef88"
            stroke="#eee5d3"
            strokeWidth="2"
          />
          <path
            d="M39 43Q61 48 82 42L80 56Q75 70 60 71Q45 69 41 56Z"
            fill="#8c4445"
          />
          <path
            d="M60 76V101M44 103H76"
            fill="none"
            stroke="#eee5d3"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </>
      ) : kind === "water" ? (
        <>
          <path
            d="M30 28H90L85 99Q59 109 35 99Z"
            fill="#f5f9f666"
            stroke="#e6eadd"
            strokeWidth="2"
          />
          <path d="M35 62Q60 69 86 62L82 96Q60 103 39 96Z" fill="#a6c5c77a" />
          <path
            d="M42 36L45 85"
            fill="none"
            stroke="#fffdf4"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </>
      ) : kind === "notebook" ? (
        <>
          <path
            d="M16 53L77 29L104 79L41 105Z"
            fill="#f4eee0"
            stroke="#624e35"
            strokeWidth="2"
          />
          <path
            d="M15 48L76 25L103 74L40 99Z"
            fill="#6f897c"
            stroke="#4e604f"
            strokeWidth="2"
          />
          <path
            d="M22 46L46 96M65 31L78 55L82 49L89 53L76 27"
            fill="none"
            stroke="#ebddae"
            strokeWidth="3"
          />
        </>
      ) : kind === "sketch" ? (
        <>
          <path
            d="M14 45L80 22L108 84L42 107Z"
            fill="#f7efd9"
            stroke="#c5b28e"
          />
          <path
            d="M38 62L56 38L87 75L51 85ZM49 57L76 70M43 51L86 89"
            stroke="#948467"
            fill="none"
            strokeWidth="1.4"
          />
          <path
            d="M85 31L111 87"
            stroke="#b97944"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path d="M111 87L113 96L107 89" fill="#484e40" />
        </>
      ) : kind === "apple" ? (
        <>
          <path
            d="M62 49C38 27 17 50 27 79Q39 112 61 99Q85 110 96 79C106 49 84 28 62 49"
            fill="#ba6048"
            stroke="#8c4e38"
            strokeWidth="1.5"
          />
          <path
            d="M61 48Q57 29 69 21"
            fill="none"
            stroke="#65543a"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path d="M66 32Q75 10 94 23Q81 39 66 32" fill="#77854d" />
          <path
            d="M37 54Q29 64 34 76"
            fill="none"
            stroke="#e1a07a"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </>
      ) : kind === "teapot" ? (
        <>
          <path
            d="M85 48C117 24 120 88 85 88"
            fill="none"
            stroke="#e3d9c2"
            strokeWidth="11"
          />
          <path
            d="M30 67L10 48L15 79L38 93"
            fill="#e8dfcb"
            stroke="#aa9a7b"
            strokeWidth="1.5"
          />
          <path
            d="M34 48Q20 96 56 105Q99 109 88 49Z"
            fill="#f5ead0"
            stroke="#9e8d6c"
            strokeWidth="1.5"
          />
          <path
            d="M32 48Q63 35 92 48M43 38Q62 25 82 38"
            fill="#d4c39d"
            stroke="#9e8d6c"
            strokeWidth="1.5"
          />
          <circle cx="63" cy="27" r="5" fill="#9e8d6c" />
          <path
            d="M43 66Q59 55 78 68M46 80Q64 66 80 82"
            fill="none"
            stroke="#8b9b76"
            strokeWidth="3"
          />
        </>
      ) : (
        <>
          <ellipse
            cx="59"
            cy="101"
            rx="42"
            ry="10"
            fill="#d8cfba"
            stroke="#9f8e6c"
          />
          <path
            d="M82 58C115 44 112 86 84 88"
            fill="none"
            stroke="#eee4cb"
            strokeWidth="8"
          />
          <path
            d="M27 52H89L83 94Q59 109 33 94Z"
            fill="#f3ead7"
            stroke="#9b8969"
            strokeWidth="1.4"
          />
          <ellipse
            cx="58"
            cy="52"
            rx="31"
            ry="9"
            fill="#d5bd8c"
            stroke="#9b8969"
            strokeWidth="1.4"
          />
          <ellipse cx="58" cy="52" rx="25" ry="5" fill="#9c6b39" />
          <path
            className="discussion-cup-steam"
            d="M48 35Q39 24 48 15M66 31Q57 20 66 10"
            fill="none"
            stroke="#eadfc9"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}

export function DiscussionTableScene({
  members,
  focus,
  follow,
  onManualLook,
  line,
  thinking,
  onDismiss,
  onVoiceChange,
}: {
  members: ParticipantId[];
  focus: FocusSeat;
  follow: boolean;
  onManualLook: () => void;
  line: TableLine | null;
  thinking: boolean;
  onDismiss: () => void;
  onVoiceChange?: (playing: boolean) => void;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 1280, height: 800 });
  const [camera, setCamera] = useState<Camera>({ yaw: 0, pitch: 0 });
  const current = useRef(camera);
  const target = useRef(camera);
  const frame = useRef(0);
  const running = useRef(false);
  const reduced = useRef(false);
  const drag = useRef<{
    x: number;
    y: number;
    yaw: number;
    pitch: number;
    moved: boolean;
  } | null>(null);
  const [dragging, setDragging] = useState(false);
  const seats = tableSeats(members.length);
  function paint(next: Camera) {
    current.current = next;
    setCamera(next);
  }
  function look(yaw: number, pitch: number, immediate = false) {
    target.current = {
      yaw: Math.max(-46, Math.min(46, yaw)),
      pitch: Math.max(-6, Math.min(6, pitch)),
    };
    if (immediate || reduced.current) {
      cancelAnimationFrame(frame.current);
      running.current = false;
      paint(target.current);
      return;
    }
    if (running.current) return;
    running.current = true;
    let last = 0;
    const tick = (now: number) => {
      const elapsed = Math.min(40, now - (last || now - 16));
      last = now;
      const blend = 1 - Math.exp(-elapsed / 125);
      const next = {
        yaw:
          current.current.yaw +
          (target.current.yaw - current.current.yaw) * blend,
        pitch:
          current.current.pitch +
          (target.current.pitch - current.current.pitch) * blend,
      };
      if (
        Math.abs(next.yaw - target.current.yaw) +
          Math.abs(next.pitch - target.current.pitch) <
        0.015
      ) {
        paint(target.current);
        running.current = false;
        return;
      }
      paint(next);
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }
  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    const observer = new ResizeObserver(() =>
      setSize({ width: node.clientWidth, height: node.clientHeight }),
    );
    observer.observe(node);
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      reduced.current = media.matches;
    };
    update();
    media.addEventListener("change", update);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", update);
      cancelAnimationFrame(frame.current);
    };
  }, []);
  useEffect(() => {
    if (!focus || (!follow && !focus.force)) return;
    const index = members.indexOf(focus.id);
    if (index >= 0) look(seats[index].bearing, 0);
    // Camera interpolation uses refs so pointer updates don't restart this effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.id, focus?.nonce, follow]);
  const project = (x: number, y: number, z: number) =>
    projectTablePoint(
      x,
      y,
      z,
      camera.yaw,
      camera.pitch,
      size.width,
      size.height,
    );
  function planePath(radius: number, y: number, offset = 0) {
    let points = Array.from({ length: 96 }, (_, index) => {
      const angle = (index / 96) * Math.PI * 2;
      return {
        x: Math.cos(angle) * (radius + Math.sin(angle * 5) * offset),
        y,
        z: 1000 + Math.sin(angle) * radius,
      };
    });
    const rad = (camera.yaw * Math.PI) / 180;
    const depth = (point: (typeof points)[number]) =>
      point.x * Math.sin(rad) + point.z * Math.cos(rad);
    const clipped: typeof points = [];
    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      const b = points[(i + 1) % points.length];
      const da = depth(a);
      const db = depth(b);
      if (da >= 120) clipped.push(a);
      if (da >= 120 !== db >= 120) {
        const t = (120 - da) / (db - da);
        clipped.push({ x: a.x + (b.x - a.x) * t, y, z: a.z + (b.z - a.z) * t });
      }
    }
    points = clipped;
    return (
      points
        .map((point, index) => {
          const p = project(point.x, point.y, point.z);
          return `${index ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        })
        .join(" ") + " Z"
    );
  }
  const top = planePath(820, -400);
  const side = planePath(825, -445);
  const lineIndex =
    line && line.speaker !== "user" ? members.indexOf(line.speaker) : -1;
  const speakerPosition =
    lineIndex >= 0
      ? project(seats[lineIndex].x, 180, seats[lineIndex].z)
      : null;

  return (
    <div
      ref={stage}
      className={`discussion-scene ${dragging ? "is-dragging" : ""}`}
      tabIndex={0}
      role="region"
      aria-label="First-person roundtable. Drag horizontally to look around, or use the left and right arrow keys. Home centres the view."
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (
          ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home"].includes(
            event.key,
          )
        ) {
          event.preventDefault();
          onManualLook();
          look(
            event.key === "Home"
              ? 0
              : target.current.yaw +
                  (event.key === "ArrowLeft"
                    ? -10
                    : event.key === "ArrowRight"
                      ? 10
                      : 0),
            event.key === "Home"
              ? 0
              : target.current.pitch +
                  (event.key === "ArrowUp"
                    ? -2
                    : event.key === "ArrowDown"
                      ? 2
                      : 0),
          );
        }
      }}
      onPointerDown={(event) => {
        if (
          event.button !== 0 ||
          (event.target as Element).closest("button,a,[data-no-look]")
        )
          return;
        drag.current = {
          x: event.clientX,
          y: event.clientY,
          ...current.current,
          moved: false,
        };
      }}
      onPointerMove={(event) => {
        const value = drag.current;
        if (!value) return;
        const dx = event.clientX - value.x;
        const dy = event.clientY - value.y;
        if (Math.hypot(dx, dy) > 4) {
          if (!value.moved) {
            event.currentTarget.setPointerCapture(event.pointerId);
            onManualLook();
          }
          value.moved = true;
          setDragging(true);
          look(
            value.yaw - dx * (size.width < 760 ? 0.12 : 0.055),
            value.pitch + dy * 0.018,
            true,
          );
        }
      }}
      onPointerUp={() => {
        drag.current = null;
        setDragging(false);
      }}
      onPointerCancel={() => {
        drag.current = null;
        setDragging(false);
      }}
    >
      <div className="discussion-room-horizon" aria-hidden="true" />
      {members.map((id, index) => {
        const person = getDiscussionParticipant(id)!;
        const seat = seats[index];
        const point = project(
          seat.x,
          person.category === "Politics & society" ? -680 : -560,
          seat.z,
        );
        const height = 740 * point.scale;
        const width =
          (person.category === "Politics & society" ? 560 : 740) * point.scale;
        const visible =
          point.depth > 260 &&
          point.x + width / 2 > -100 &&
          point.x - width / 2 < size.width + 100;
        return (
          <div
            key={id}
            className={`discussion-seat ${line?.speaker === id ? "is-speaking" : ""} ${person.contextOnly ? "is-context" : ""}`}
            style={
              {
                left: point.x - width / 2,
                top: point.y - height,
                width,
                height,
                opacity: visible ? 1 : 0,
                "--seat-accent": person.accent,
              } as React.CSSProperties
            }
            aria-hidden="true"
          >
            <div className="discussion-seat__chair" />
            <div className="discussion-seat__person">
              {person.category === "Politics & society" && (
                <svg
                  className="discussion-seated-jacket"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d={
                      id === "nelson-mandela"
                        ? "M7 63H65L68 100H5Z"
                        : id === "donald-trump"
                          ? "M24 59H78L87 100H15Z"
                          : "M24 59H80L89 100H16Z"
                    }
                    fill={
                      id === "nelson-mandela"
                        ? "#347d43"
                        : id === "donald-trump"
                          ? "#064895"
                          : "#68614f"
                    }
                    stroke="#24241f"
                    strokeWidth=".7"
                  />
                  {id === "donald-trump" && (
                    <path d="M48 59H56L57 73L52 78L47 73Z" fill="#ed3022" />
                  )}
                </svg>
              )}
              <DiscussionPortrait person={person} figure decorative />
            </div>
          </div>
        );
      })}
      <svg
        className="discussion-wood"
        viewBox={`0 0 ${size.width} ${size.height}`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="discussion-wood-tone" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c9a27b" />
            <stop offset=".45" stopColor="#b78a60" />
            <stop offset="1" stopColor="#a67c53" />
          </linearGradient>
          <clipPath id="discussion-table-clip">
            <path d={top} />
          </clipPath>
        </defs>
        <path d={side} fill="#856040" stroke="#745336" strokeWidth="2" />
        <path
          d={top}
          fill="url(#discussion-wood-tone)"
          stroke="#9b7552"
          strokeWidth="1.2"
        />
        <g
          clipPath="url(#discussion-table-clip)"
          fill="none"
          stroke="#755033"
          strokeWidth=".9"
          opacity=".2"
        >
          {Array.from({ length: 17 }, (_, index) => (
            <path
              key={index}
              d={planePath(70 + index * 43, -398, 5 + (index % 3) * 4)}
            />
          ))}
          <path
            d={planePath(792, -398)}
            stroke="#e6ccaa"
            strokeWidth="2"
            opacity=".5"
          />
        </g>
      </svg>
      {members.map((id, index) => {
        const person = getDiscussionParticipant(id)!;
        const seat = seats[index];
        const point = project(
          seat.x * 0.73,
          -415,
          1000 + (seat.z - 1000) * 0.72,
        );
        const length = 115 * point.scale;
        return (
          <div
            key={id}
            className={`discussion-world-prop ${line?.speaker === id ? "is-speaking" : ""}`}
            style={{
              left: point.x - length / 2,
              top: point.y - length,
              width: length,
              height: length,
              opacity: point.x > -200 && point.x < size.width + 200 ? 1 : 0,
            }}
          >
            <TableProp kind={person.prop} />
          </div>
        );
      })}
      {[
        { x: 0, z: 1060, kind: "teapot", length: 140 },
        { x: 345, z: 700, kind: "tea", length: 110 },
        { x: -345, z: 765, kind: "notebook", length: 145 },
      ].map((prop) => {
        const p = project(prop.x, -410, prop.z);
        const length = prop.length * p.scale;
        return (
          <div
            key={prop.kind}
            className="discussion-world-prop discussion-world-prop--shared"
            style={{
              left: p.x - length / 2,
              top: p.y - length,
              width: length,
              height: length,
            }}
          >
            <TableProp kind={prop.kind} />
          </div>
        );
      })}
      <div className="discussion-look-controls" data-no-look>
        <button
          aria-label="Look left around the table"
          onClick={() => {
            onManualLook();
            look(target.current.yaw - 16, 0);
          }}
        >
          ←
        </button>
        <span>DRAG TO LOOK AROUND</span>
        <button
          aria-label="Look right around the table"
          onClick={() => {
            onManualLook();
            look(target.current.yaw + 16, 0);
          }}
        >
          →
        </button>
      </div>
      {thinking && (
        <div className="discussion-thinking" role="status" data-no-look>
          <i />
          <i />
          <i />
          <span>A guest is gathering a thought…</span>
        </div>
      )}
      {line && line.speaker !== "user" && speakerPosition && (
        <article
          key={line.id}
          className="discussion-speech"
          data-no-look
          aria-live="polite"
          style={
            {
              left:
                size.width < 760
                  ? "50%"
                  : Math.max(
                      22,
                      Math.min(size.width - 336, speakerPosition.x + 100),
                    ),
              top:
                size.width < 760
                  ? "auto"
                  : Math.max(
                      110,
                      Math.min(size.height - 360, speakerPosition.y + 35),
                    ),
              "--speaker-accent": getDiscussionParticipant(line.speaker)!
                .accent,
            } as React.CSSProperties
          }
        >
          <header>
            <span>
              {getDiscussionParticipant(line.speaker)!.contextOnly
                ? "HISTORICAL CONTEXT"
                : getDiscussionParticipant(line.speaker)!.name}
            </span>
            <button aria-label="Dismiss speech bubble" onClick={onDismiss}>
              ×
            </button>
          </header>
          <p>{line.content}</p>
          <VoiceReply
            text={line.content}
            speaker={getDiscussionParticipant(line.speaker)!.name}
            contextKey={line.id}
            disabled={thinking}
            onPlaybackChange={onVoiceChange}
          />
          <footer>
            {line.mode === "demo"
              ? "Prepared interpretation"
              : "AI interpretation"}{" "}
            · Not an authentic quotation
          </footer>
        </article>
      )}
    </div>
  );
}
