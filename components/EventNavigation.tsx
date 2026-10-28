"use client";
import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal, flushSync } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import type { HistoryEvent } from "@/content/events";
type Flight = {
  event: HistoryEvent;
  rect: { left: number; top: number; width: number; height: number };
};
const Context = createContext<
  ((event: HistoryEvent, node: HTMLElement) => void) | null
>(null);
export function EventNavigation({ children }: { children: ReactNode }) {
  const router = useRouter(),
    pathname = usePathname();
  const [flight, setFlight] = useState<Flight | null>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const fallback = useRef<ReturnType<typeof setTimeout> | null>(null);
  useLayoutEffect(() => {
    if (!flight || pathname !== `/events/${flight.event.slug}`) return;
    let animation: Animation | undefined;
    const frame = requestAnimationFrame(() => {
      animation = overlay.current?.animate(
        [
          {
            left: `${flight.rect.left}px`,
            top: `${flight.rect.top}px`,
            width: `${flight.rect.width}px`,
            height: `${flight.rect.height}px`,
            borderRadius: "100px 100px 3px 3px",
          },
          {
            left: "0px",
            top: "0px",
            width: "100vw",
            height: "100svh",
            borderRadius: "0px",
          },
        ],
        {
          duration: 850,
          easing: "cubic-bezier(.22,.8,.2,1)",
          fill: "forwards",
        },
      );
      if (animation)
        animation.onfinish = () => {
          setFlight(null);
          if (fallback.current) clearTimeout(fallback.current);
        };
      else setFlight(null);
    });
    return () => {
      cancelAnimationFrame(frame);
      animation?.cancel();
    };
  }, [flight, pathname]);
  useLayoutEffect(
    () => () => {
      if (fallback.current) clearTimeout(fallback.current);
    },
    [],
  );
  function enter(event: HistoryEvent, node: HTMLElement) {
    if (flight) return;
    const href = `/events/${event.slug}`;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      router.push(href);
      return;
    }
    const r = node.getBoundingClientRect();
    flushSync(() =>
      setFlight({
        event,
        rect: { left: r.left, top: r.top, width: r.width, height: r.height },
      }),
    );
    fallback.current = setTimeout(() => setFlight(null), 3500);
    router.push(href);
  }
  return (
    <Context.Provider value={enter}>
      {children}
      {flight &&
        createPortal(
          <div className="event-flight-shade" aria-hidden="true">
            <div
              ref={overlay}
              className={`event-flight ${pathname === `/events/${flight.event.slug}` ? "is-arriving" : ""}`}
              style={flight.rect}
            >
              <img src={flight.event.galleryImage} alt="" />
              <img
                className="event-flight__scene"
                src={flight.event.image}
                alt=""
              />
            </div>
            <span>STEPPING INTO {flight.event.place.toUpperCase()}</span>
          </div>,
          document.body,
        )}
    </Context.Provider>
  );
}
export const useEventNavigation = () => useContext(Context);
