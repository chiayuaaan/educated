"use client";

import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import { useRef, useState } from "react";

export type PropKind = "wine" | "book" | "flask" | "prism" | "manuscript" | "lamp" | "flower" | "palette";

type InteractivePropProps = {
  id: string;
  label: string;
  hint: string;
  kind: PropKind;
  x: number;
  y: number;
  discovered: boolean;
  onDiscover: (id: string, message: string) => void;
};

export function InteractiveProp({ id, label, hint, kind, x, y, discovered, onDiscover }: InteractivePropProps) {
  const startRef = useRef({ x: 0, y: 0 });
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  function beginDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    startRef.current = { x: event.clientX, y: event.clientY };
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    if (!dragging) return;
    const limit = 42;
    setOffset({
      x: Math.max(-limit, Math.min(limit, event.clientX - startRef.current.x)),
      y: Math.max(-limit, Math.min(limit, event.clientY - startRef.current.y)),
    });
  }

  function releaseDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    if (!dragging) return;
    setDragging(false);
    setOffset({ x: 0, y: 0 });
    onDiscover(id, hint);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  const style = {
    "--prop-x": `${x}%`,
    "--prop-y": `${y}%`,
    "--drag-x": `${offset.x}px`,
    "--drag-y": `${offset.y}px`,
  } as CSSProperties;

  return (
    <button
      type="button"
      className={`interactive-prop interactive-prop--${kind} ${dragging ? "is-dragging" : ""} ${discovered ? "is-discovered" : ""}`}
      style={style}
      aria-label={`${label}. Drag, tap or press Enter to inspect.`}
      aria-pressed={discovered}
      onPointerDown={beginDrag}
      onPointerMove={moveDrag}
      onPointerUp={releaseDrag}
      onPointerCancel={releaseDrag}
      onClick={() => onDiscover(id, hint)}
    >
      <span className="interactive-prop__art" aria-hidden="true"><i /></span>
      <span className="interactive-prop__hint">{discovered ? hint : label}</span>
    </button>
  );
}
