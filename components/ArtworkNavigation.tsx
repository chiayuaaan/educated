"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { createPortal, flushSync } from "react-dom";
import type { Artwork } from "@/content/artworks";
import { ArtworkVisual } from "./ArtworkVisual";

type Rectangle = { left: number; top: number; width: number; height: number };
type Flight = { work: Artwork; from: Rectangle; href: string };
type Navigation = {
  open: (href: string, work: Artwork) => void;
  busy: boolean;
};
const ArtworkNavigation = createContext<Navigation | null>(null);

export function ArtworkExperience({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [flight, setFlight] = useState<Flight | null>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const animation = useRef<Animation | null>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useLayoutEffect(() => {
    if (!flight || pathname !== flight.href.split("?")[0]) return;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        const page = flight.href.includes("?")
          ? ".art-carousel"
          : ".art-detail";
        const destination = document.querySelector(
          `${page} [data-artwork-visual="${flight.work.slug}"]`,
        );
        const node = overlay.current;
        if (!destination || !node) {
          setFlight(null);
          return;
        }
        const to = destination.getBoundingClientRect();
        animation.current = node.animate(
          [
            {
              left: `${flight.from.left}px`,
              top: `${flight.from.top}px`,
              width: `${flight.from.width}px`,
              height: `${flight.from.height}px`,
            },
            {
              left: `${to.left}px`,
              top: `${to.top}px`,
              width: `${to.width}px`,
              height: `${to.height}px`,
            },
          ],
          {
            duration: 760,
            easing: "cubic-bezier(.22,.8,.2,1)",
            fill: "forwards",
          },
        );
        animation.current.onfinish = () => {
          if (timeout.current) clearTimeout(timeout.current);
          setFlight(null);
        };
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, flight]);

  useLayoutEffect(
    () => () => {
      animation.current?.cancel();
      if (timeout.current) clearTimeout(timeout.current);
    },
    [],
  );

  function open(href: string, work: Artwork) {
    if (flight) return;
    const source = document.querySelector(
      `[data-artwork-visual="${work.slug}"]`,
    );
    if (
      !source ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      router.push(href);
      return;
    }
    const rect = source.getBoundingClientRect();
    flushSync(() =>
      setFlight({
        work,
        href,
        from: {
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
        },
      }),
    );
    timeout.current = setTimeout(() => setFlight(null), 4_500);
    router.push(href, { scroll: false });
  }

  return (
    <ArtworkNavigation.Provider value={{ open, busy: Boolean(flight) }}>
      <div className={`art-experience ${flight ? "is-travelling" : ""}`}>
        {flight && (
          <style>{`.art-experience [data-artwork-visual="${flight.work.slug}"]{visibility:hidden!important}`}</style>
        )}
        {children}
      </div>
      {flight &&
        createPortal(
          <div
            ref={overlay}
            className="art-travel"
            aria-hidden="true"
            style={flight.from}
          >
            <ArtworkVisual work={flight.work} priority />
          </div>,
          document.body,
        )}
    </ArtworkNavigation.Provider>
  );
}

export function useArtworkNavigation() {
  return useContext(ArtworkNavigation);
}

export function ArtworkRouteLink({
  href,
  work,
  children,
  className,
  label,
  onClick,
}: {
  href: string;
  work: Artwork;
  children: ReactNode;
  className?: string;
  label?: string;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  const navigation = useArtworkNavigation();
  return (
    <Link
      href={href}
      className={className}
      aria-label={label}
      onClick={(event) => {
        onClick?.(event);
        if (
          event.defaultPrevented ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          event.button !== 0 ||
          !navigation
        )
          return;
        event.preventDefault();
        navigation.open(href, work);
      }}
    >
      {children}
    </Link>
  );
}
